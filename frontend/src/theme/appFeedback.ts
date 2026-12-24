import { Modal, message, notification } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'
import type { ModalStaticFunctions } from 'antd/es/modal/confirm'
import type { NotificationInstance } from 'antd/es/notification/interface'

type ModalApi = Omit<ModalStaticFunctions, 'warn'>

let messageInstance: MessageInstance = message
let modalInstance: ModalApi = Modal
let notificationInstance: NotificationInstance = notification

export function registerAppFeedback(instances: {
  message: MessageInstance
  modal: ModalApi
  notification: NotificationInstance
}) {
  messageInstance = instances.message
  modalInstance = instances.modal
  notificationInstance = instances.notification
}

export function resetAppFeedback() {
  messageInstance = message
  modalInstance = Modal
  notificationInstance = notification
}

export const appMessage: MessageInstance = new Proxy({} as MessageInstance, {
  get(_target, prop) {
    const value = Reflect.get(messageInstance, prop, messageInstance)
    return typeof value === 'function' ? value.bind(messageInstance) : value
  },
})

export const appModal: ModalApi = new Proxy({} as ModalApi, {
  get(_target, prop) {
    const value = Reflect.get(modalInstance, prop, modalInstance)
    return typeof value === 'function' ? value.bind(modalInstance) : value
  },
})

export const appNotification: NotificationInstance = new Proxy({} as NotificationInstance, {
  get(_target, prop) {
    const value = Reflect.get(notificationInstance, prop, notificationInstance)
    return typeof value === 'function' ? value.bind(notificationInstance) : value
  },
})
