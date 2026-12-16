from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, or_, select, union_all
from sqlalchemy.orm import Query as SqlAlchemyQuery
from sqlalchemy.orm import Session, defer, selectinload

from app.api.deps import get_current_user
from app.api.routes.documents import _set_ai_editing_statuses
from app.db.session import get_db
from app.models.document import Document
from app.models.document_group import DocumentGroup
from app.models.user import User
from app.schemas.document import DocumentGroupRead, DocumentSummary
from app.schemas.workbench import (
    DocumentPageRead,
    WorkbenchDocumentPageRead,
    WorkbenchDocumentSummary,
    WorkbenchGroupedRead,
    WorkbenchGroupItemRead,
    WorkbenchGroupPageRead,
)
from app.services.document_access import accessible_document_groups_query, accessible_documents_query

router = APIRouter(prefix="/api/workbench", tags=["workbench"])

DEFAULT_GROUP_PAGE_SIZE = 10
DEFAULT_DOCUMENT_PAGE_SIZE = 20
DEFAULT_GROUP_DOCUMENT_PAGE_SIZE = 5
MAX_GROUP_PAGE_SIZE = 50
MAX_DOCUMENT_PAGE_SIZE = 100


def _document_options(query: SqlAlchemyQuery) -> SqlAlchemyQuery:
    return query.options(
        defer(Document.current_html),
        selectinload(Document.created_by),
        selectinload(Document.last_modified_by),
        selectinload(Document.allowed_users),
        selectinload(Document.allowed_groups),
    )


def _document_page(query: SqlAlchemyQuery, db: Session, page: int, page_size: int) -> DocumentPageRead:
    total = query.with_entities(func.count(Document.id)).scalar()
    documents = (
        _document_options(query)
        .order_by(desc(Document.updated_at), Document.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return DocumentPageRead(
        items=_set_ai_editing_statuses(db, documents),
        total=total,
        page=page,
        page_size=page_size,
    )


def _accessible_documents(db: Session, user: User) -> SqlAlchemyQuery:
    return accessible_documents_query(db.query(Document), user)


def _accessible_group(db: Session, group_id: int, user: User) -> DocumentGroup:
    group = accessible_document_groups_query(db.query(DocumentGroup), user).filter(DocumentGroup.id == group_id).first()
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="分组不存在")
    return group


@router.get("/groups", response_model=WorkbenchGroupedRead)
def list_workbench_groups(
    page: int = Query(1, ge=1),
    page_size: int = Query(DEFAULT_GROUP_PAGE_SIZE, ge=1, le=MAX_GROUP_PAGE_SIZE),
    document_page_size: int = Query(DEFAULT_GROUP_DOCUMENT_PAGE_SIZE, ge=1, le=MAX_DOCUMENT_PAGE_SIZE),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkbenchGroupedRead:
    groups_query = accessible_document_groups_query(db.query(DocumentGroup), current_user)
    group_total = groups_query.with_entities(func.count(DocumentGroup.id)).scalar()
    groups = (
        groups_query.options(
            selectinload(DocumentGroup.owner),
            selectinload(DocumentGroup.last_modified_by),
            selectinload(DocumentGroup.allowed_users),
            selectinload(DocumentGroup.allowed_groups),
        )
        .order_by(desc(DocumentGroup.updated_at), DocumentGroup.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    group_ids = [group.id for group in groups]
    visible = _accessible_documents(db, current_user)
    totals = dict(visible.with_entities(Document.group_id, func.count(Document.id))
                  .filter(or_(Document.group_id.in_(group_ids), Document.group_id.is_(None)))
                  .group_by(Document.group_id).all())
    # Bounded branches keep only the first page of IDs per group on MySQL 5.7 and SQLite.
    selections = []
    for group_id in [*group_ids, None]:
        top = (visible.with_entities(Document.id)
               .filter(Document.group_id == group_id)
               .order_by(Document.updated_at.desc(), Document.id.desc())
               .limit(document_page_size).subquery())
        selections.append(select(top.c.id))
    selected = union_all(*selections).subquery()
    documents = (_document_options(db.query(Document)).join(selected, selected.c.id == Document.id)
                 .order_by(Document.updated_at.desc(), Document.id.desc()).all())
    by_group: dict[int | None, list[Document]] = {}
    for document in _set_ai_editing_statuses(db, documents):
        by_group.setdefault(document.group_id, []).append(document)

    def preview(group_id: int | None) -> DocumentPageRead:
        return DocumentPageRead(
            items=by_group.get(group_id, []), total=totals.get(group_id, 0),
            page=1, page_size=document_page_size,
        )

    items = [
        WorkbenchGroupItemRead(
            group=DocumentGroupRead.model_validate(group),
            document_total=totals.get(group.id, 0),
            documents=preview(group.id),
        )
        for group in groups
    ]
    return WorkbenchGroupedRead(
        groups=WorkbenchGroupPageRead(items=items, total=group_total, page=page, page_size=page_size),
        ungrouped=preview(None),
    )


@router.get("/groups/{group_id}/documents", response_model=DocumentPageRead)
def list_group_documents(
    group_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(DEFAULT_GROUP_DOCUMENT_PAGE_SIZE, ge=1, le=MAX_DOCUMENT_PAGE_SIZE),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentPageRead:
    _accessible_group(db, group_id, current_user)
    return _document_page(_accessible_documents(db, current_user).filter(Document.group_id == group_id), db, page, page_size)


@router.get("/ungrouped/documents", response_model=DocumentPageRead)
def list_ungrouped_documents(
    page: int = Query(1, ge=1),
    page_size: int = Query(DEFAULT_GROUP_DOCUMENT_PAGE_SIZE, ge=1, le=MAX_DOCUMENT_PAGE_SIZE),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentPageRead:
    return _document_page(_accessible_documents(db, current_user).filter(Document.group_id.is_(None)), db, page, page_size)


@router.get("/documents", response_model=WorkbenchDocumentPageRead)
def list_workbench_documents(
    page: int = Query(1, ge=1),
    page_size: int = Query(DEFAULT_DOCUMENT_PAGE_SIZE, ge=1, le=MAX_DOCUMENT_PAGE_SIZE),
    query: str = Query("", max_length=256),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkbenchDocumentPageRead:
    documents_query = _accessible_documents(db, current_user).outerjoin(DocumentGroup, Document.group_id == DocumentGroup.id)
    keyword = query.strip()
    if keyword:
        pattern = f"%{keyword}%"
        documents_query = documents_query.filter(or_(Document.title.ilike(pattern), DocumentGroup.name.ilike(pattern)))

    total = documents_query.with_entities(func.count(Document.id)).scalar()
    rows = (
        _document_options(documents_query)
        .add_columns(DocumentGroup.name.label("group_name"))
        .order_by(desc(Document.updated_at), Document.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    documents = _set_ai_editing_statuses(db, [document for document, _group_name in rows])
    items = []
    for document, (_row_document, group_name) in zip(documents, rows, strict=True):
        payload = DocumentSummary.model_validate(document).model_dump()
        items.append(WorkbenchDocumentSummary(**payload, group_name=group_name))
    return WorkbenchDocumentPageRead(items=items, total=total, page=page, page_size=page_size)
