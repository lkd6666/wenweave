import { useEffect, useState } from 'react'
import { formatBeijingTime } from '../../utils/beijingTime'
import { Button, Card, Empty, Form, Grid, Input, Modal, Popconfirm, Select, Space, Spin, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { PlusOutlined } from '@ant-design/icons'
import { ApiError } from '../../api/client'
import { userGroupsApi } from '../../api/userGroups'
import { usersApi } from '../../api/users'
import { appMessage } from '../../theme/appFeedback'
import type { User, UserGroup } from '../../types'

const { Title, Text } = Typography

export default function AdminUserGroupsPage() {
  const [groups, setGroups] = useState<UserGroup[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [editingGroup, setEditingGroup] = useState<UserGroup | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg

  const loadData = async () => {
    setLoading(true)
    try {
      const [groupData, userData] = await Promise.all([userGroupsApi.list(), usersApi.list()])
      setGroups(groupData)
      setUsers(userData)
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载用户组失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const openCreate = () => {
    setEditingGroup(null)
    form.resetFields()
    form.setFieldsValue({ user_ids: [] })
    setModalOpen(true)
  }

  const openEdit = (group: UserGroup) => {
    setEditingGroup(group)
    form.setFieldsValue({ name: group.name, user_ids: group.members.map((member) => member.id) })
    setModalOpen(true)
  }

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editingGroup) {
        await userGroupsApi.update(editingGroup.id, values)
        appMessage.success('用户组已更新')
      } else {
        await userGroupsApi.create(values)
        appMessage.success('用户组已创建')
      }
      setModalOpen(false)
      void loadData()
    } catch (err) {
      if (err instanceof ApiError) appMessage.error(String(err.detail))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (group: UserGroup) => {
    try {
      await userGroupsApi.remove(group.id)
      appMessage.success('用户组已删除')
      void loadData()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '删除用户组失败')
    }
  }

  const groupActions = (group: UserGroup) => (
    <Space wrap>
      <Button size="small" onClick={() => openEdit(group)}>编辑</Button>
      <Popconfirm title={`删除用户组“${group.name}”？`} onConfirm={() => void handleDelete(group)}>
        <Button size="small" danger>删除</Button>
      </Popconfirm>
    </Space>
  )

  const columns: ColumnsType<UserGroup> = [
    { title: '用户组', dataIndex: 'name', key: 'name', width: 240 },
    {
      title: '成员',
      dataIndex: 'members',
      key: 'members',
      render: (members: UserGroup['members']) => (
        <Space size={[4, 4]} wrap>
          {members.slice(0, 6).map((member) => (
            <Tag key={member.id} color={member.is_active ? 'blue' : 'default'}>
              {member.display_name || member.username}
            </Tag>
          ))}
          {members.length > 6 && <Tag>+{members.length - 6}</Tag>}
          {members.length === 0 && <Text type="secondary">暂无成员</Text>}
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 190,
      render: (value: string) => formatBeijingTime(value),
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      render: (_, group) => groupActions(group),
    },
  ]

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <Title level={4} style={{ margin: 0 }}>用户组</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建用户组</Button>
      </div>
      <Card>
        {isCompact ? (
          <Spin spinning={loading}>
            {groups.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户组" />
            ) : (
              <div className="responsive-card-list" aria-label="用户组列表">
                {groups.map((group) => (
                  <article className="responsive-data-card" key={group.id}>
                    <div className="responsive-data-card-heading">
                      <strong>{group.name}</strong>
                      <span className="responsive-data-card-secondary">创建于 {formatBeijingTime(group.created_at)}</span>
                    </div>
                    <div className="responsive-data-card-tags">
                      {group.members.length ? group.members.map((member) => (
                        <Tag key={member.id} color={member.is_active ? 'blue' : 'default'}>
                          {member.display_name || member.username}
                        </Tag>
                      )) : <Text type="secondary">暂无成员</Text>}
                    </div>
                    <div className="responsive-data-card-actions">{groupActions(group)}</div>
                  </article>
                ))}
              </div>
            )}
          </Spin>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={groups}
            loading={loading}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        )}
      </Card>

      <Modal
        title={editingGroup ? `编辑用户组：${editingGroup.name}` : '新建用户组'}
        open={modalOpen}
        className="admin-user-group-modal"
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="用户组名称" rules={[{ required: true, whitespace: true, message: '请输入用户组名称' }]}>
            <Input maxLength={64} />
          </Form.Item>
          <Form.Item name="user_ids" label="成员">
            <Select
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="选择用户"
              options={users.map((user) => ({
                value: user.id,
                label: `${user.display_name || user.username}（${user.username}）${user.is_active ? '' : ' - 已禁用'}`,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
