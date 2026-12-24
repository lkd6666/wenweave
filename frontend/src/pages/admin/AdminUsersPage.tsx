import { useEffect, useState } from 'react'
import { formatBeijingTime } from '../../utils/beijingTime'
import {
  Button,
  Card,
  Empty,
  Form,
  Grid,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { PlusOutlined } from '@ant-design/icons'
import { usersApi } from '../../api/users'
import { ApiError } from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import { appMessage } from '../../theme/appFeedback'
import type { User } from '../../types'

const { Title } = Typography

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user)
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm] = Form.useForm()
  const [creating, setCreating] = useState(false)

  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [editForm] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg

  const loadUsers = async () => {
    setLoading(true)
    try {
      const data = await usersApi.list()
      setUsers(data)
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadUsers()
  }, [])

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields()
      setCreating(true)
      await usersApi.create(values)
      appMessage.success('用户创建成功')
      setCreateOpen(false)
      createForm.resetFields()
      void loadUsers()
    } catch (err) {
      if (err instanceof ApiError) {
        appMessage.error(String(err.detail))
      }
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (user: User) => {
    setEditingUser(user)
    editForm.setFieldsValue({ display_name: user.display_name, role: user.role, is_active: user.is_active, password: '' })
  }

  const handleSaveEdit = async () => {
    if (!editingUser) return
    try {
      const values = await editForm.validateFields()
      setSaving(true)
      const payload: Record<string, unknown> = {
        display_name: values.display_name,
        role: values.role,
        is_active: values.is_active,
      }
      if (values.password) {
        payload.password = values.password
      }
      await usersApi.update(editingUser.id, payload)
      appMessage.success('用户信息已更新')
      setEditingUser(null)
      void loadUsers()
    } catch (err) {
      if (err instanceof ApiError) {
        appMessage.error(String(err.detail))
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (user: User) => {
    try {
      await usersApi.remove(user.id)
      appMessage.success('用户已删除')
      void loadUsers()
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '删除失败')
    }
  }

  const userActions = (user: User) => (
    <Space wrap>
      <Button size="small" onClick={() => openEdit(user)}>
        编辑
      </Button>
      <Popconfirm
        title="确认删除该用户？"
        disabled={user.id === currentUser?.id}
        onConfirm={() => handleDelete(user)}
      >
        <Button size="small" danger disabled={user.id === currentUser?.id}>
          删除
        </Button>
      </Popconfirm>
    </Space>
  )

  const columns: ColumnsType<User> = [
    { title: '账号', dataIndex: 'username', key: 'username' },
    { title: '用户名', dataIndex: 'display_name', key: 'display_name' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: User['role']) => (
        <Tag color={role === 'admin' ? 'blue' : 'default'}>{role === 'admin' ? '管理员' : '普通用户'}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (active: boolean) => <Tag color={active ? 'green' : 'red'}>{active ? '启用' : '已禁用'}</Tag>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v: string) => formatBeijingTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, user) => userActions(user),
    },
  ]

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <Title level={4} style={{ margin: 0 }}>
          用户管理
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          新建用户
        </Button>
      </div>

      <Card>
        {isCompact ? (
          <Spin spinning={loading}>
            {users.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户" />
            ) : (
              <div className="responsive-card-list" aria-label="用户列表">
                {users.map((user) => (
                  <article className="responsive-data-card" key={user.id}>
                    <div className="responsive-data-card-heading">
                      <div>
                        <strong>{user.display_name || user.username}</strong>
                        <div className="responsive-data-card-secondary">账号：{user.username}</div>
                      </div>
                      <Tag color={user.is_active ? 'green' : 'red'}>{user.is_active ? '启用' : '已禁用'}</Tag>
                    </div>
                    <div className="responsive-data-card-meta">
                      <Tag color={user.role === 'admin' ? 'blue' : 'default'}>{user.role === 'admin' ? '管理员' : '普通用户'}</Tag>
                      <span>创建于 {formatBeijingTime(user.created_at)}</span>
                    </div>
                    <div className="responsive-data-card-actions">{userActions(user)}</div>
                  </article>
                ))}
              </div>
            )}
          </Spin>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={users}
            loading={loading}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        )}
      </Card>

      <Modal
        title="新建用户"
        open={createOpen}
        className="admin-user-modal"
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreate}
        confirmLoading={creating}
        destroyOnHidden
      >
        <Form form={createForm} layout="vertical" initialValues={{ role: 'user' }}>
          <Form.Item name="username" label="账号" rules={[{ required: true, min: 3, message: '账号至少 3 个字符' }]}>
            <Input autoComplete="off" />
          </Form.Item>
          <Form.Item name="display_name" label="用户名" rules={[{ required: true, whitespace: true, message: '请输入用户名' }]}>
            <Input autoComplete="name" />
          </Form.Item>
          <Form.Item name="password" label="初始密码" rules={[{ required: true, min: 6, message: '密码至少 6 个字符' }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'user', label: '普通用户' },
                { value: 'admin', label: '管理员' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`编辑用户：${editingUser?.username ?? ''}`}
        open={!!editingUser}
        className="admin-user-modal"
        onCancel={() => setEditingUser(null)}
        onOk={handleSaveEdit}
        confirmLoading={saving}
        destroyOnHidden
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="display_name" label="用户名" rules={[{ required: true, whitespace: true, message: '请输入用户名' }]}>
            <Input autoComplete="name" />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select
              disabled={editingUser?.id === currentUser?.id}
              options={[
                { value: 'user', label: '普通用户' },
                { value: 'admin', label: '管理员' },
              ]}
            />
          </Form.Item>
          <Form.Item name="is_active" label="账号状态" valuePropName="checked">
            <Switch
              disabled={editingUser?.id === currentUser?.id}
              checkedChildren="启用"
              unCheckedChildren="禁用"
            />
          </Form.Item>
          <Form.Item name="password" label="重置密码（留空则不修改）" rules={[{ min: 6, message: '密码至少 6 个字符' }]}>
            <Input.Password autoComplete="new-password" placeholder="留空表示不修改密码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
