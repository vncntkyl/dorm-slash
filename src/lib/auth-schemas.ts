import { z } from "zod"

const credentials = {
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
}

export const nicknameSchema = z
  .string()
  .trim()
  .min(1, "Enter your nickname.")
  .max(40, "Nickname must be 40 characters or fewer.")

export const loginSchema = z.object({
  ...credentials,
  name: z.string(),
  nickname: z.string(),
  mobile_number: z.string(),
  confirm_password: z.string(),
})

export const registerSchema = z
  .object({
    ...credentials,
    nickname: nicknameSchema,
    name: z
      .string()
      .trim()
      .min(1, "Enter your full name.")
      .max(120, "Name must be 120 characters or fewer."),
    mobile_number: z
      .string()
      .trim()
      .min(1, "Enter your mobile number.")
      .max(30, "Mobile number must be 30 characters or fewer.")
      .regex(/^\+?[\d\s().-]{7,30}$/, "Enter a valid mobile number."),
    password: z.string().min(6, "Use at least 6 characters."),
    confirm_password: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: "Your passwords don't match.",
    path: ["confirm_password"],
  })

export type AuthFormValues = z.input<typeof registerSchema>
