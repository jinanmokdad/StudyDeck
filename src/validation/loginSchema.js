import * as z from "zod";

// Rules for the login form. Zod checks the shape of the input here;
// whether the email and password are correct is checked by the API (POST /auth).
const loginSchema = z.object({
    email: z.string().trim().min(1, "Email is required.").pipe(z.email("Enter a valid email address.")),
    password: z.string().min(1, "Password is required."),
});

export default loginSchema;
