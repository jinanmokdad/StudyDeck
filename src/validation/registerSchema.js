import * as z from "zod";

// Rules for the Create account form. The API checks the same rules again
// (frontend validation alone is not enough), and also that the email is new.
const registerSchema = z.object({
    name: z.string().trim()
        .min(1, "Name is required.")
        .min(2, "Name must be at least 2 characters.")
        .max(60, "Name must be 60 characters or less."),
    email: z.string().trim().min(1, "Email is required.").pipe(z.email("Enter a valid email address.")),
    password: z.string()
        .min(1, "Password is required.")
        .min(8, "Password must be at least 8 characters.")
        .max(72, "Password must be 72 characters or less."),
    confirmPassword: z.string().min(1, "Please type your password again."),
}).refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
});

export default registerSchema;
