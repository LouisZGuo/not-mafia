import type { Static } from '@sinclair/typebox';

import { Type as T } from '@sinclair/typebox';

export const clientPositionSchema = T.Union([
  T.Literal('host'),
  T.Literal('moderator'),
  T.Literal('guest'),
]);
export type clientPosition = Static<typeof clientPositionSchema>;



export const clientInfoSchema = T.Object({
  position: clientPositionSchema,
  username: T.String(),
  status: T.Union([T.Literal('connected'), T.Literal('disconnected')]),
} as const);
export type clientInfo = Static<typeof clientInfoSchema>;

export const memoSchema = T.Object({
  identity: T.String(),
  contents: T.String(),
} as const);
export type memo = Static<typeof memoSchema>;



export const roomInfoMessageSchema = T.Object({
  type: T.Literal('room-info'),
  position: clientPositionSchema,
  clients: T.Array(clientInfoSchema),
  open: T.Boolean(),
});
export type roomInfoMessage = Static<typeof roomInfoMessageSchema>;

export const clientMemoMessageSchema = T.Object({
  type: T.Literal('client-memo'),
  memo: memoSchema,
} as const);
export type clientMemoMessage = Static<typeof clientMemoMessageSchema>;

export const serverMemoMessageSchema = T.Object({
  type: T.Literal('server-memo'),
  sender: T.String(),
  memo: memoSchema,
} as const);
export type serverMemoMessage = Static<typeof serverMemoMessageSchema>;

export const kickMessageSchema = T.Object({
  type: T.Literal('kick'),
  username: T.String(),
  reason: T.String(),
} as const);
export type kickMessage = Static<typeof kickMessageSchema>;

export const promoteMessageSchema = T.Object({
  type: T.Literal('promote'),
  username: T.String(),
} as const);
export type promoteMessage = Static<typeof promoteMessageSchema>;

export const demoteMessageSchema = T.Object({
  type: T.Literal('demote'),
  username: T.String(),
} as const);
export type demoteMessage = Static<typeof demoteMessageSchema>;

export const closeMessageSchema = T.Object({
  type: T.Literal('close'),
} as const);
export type closeMessage = Static<typeof closeMessageSchema>;

export const openMessageSchema = T.Object({
  type: T.Literal('open'),
} as const);
export type openMessage = Static<typeof openMessageSchema>;

export const clientBoundMessageSchema = T.Union([
  roomInfoMessageSchema,
  serverMemoMessageSchema,
]);
export type clientBoundMessage = Static<typeof clientBoundMessageSchema>;

export const serverBoundMessageSchema = T.Union([
  clientMemoMessageSchema,
  kickMessageSchema,
  promoteMessageSchema,
  demoteMessageSchema,
  closeMessageSchema,
  openMessageSchema,
]);
export type serverBoundMessage = Static<typeof serverBoundMessageSchema>;
