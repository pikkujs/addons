import { z } from 'zod'

export const linkSecretSchema = z.string().min(32)

export const urlSchema = z.string().max(2000)

export const addressSchema = z.string().max(320)
