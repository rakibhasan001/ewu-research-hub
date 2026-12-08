import AuthShell from "../../components/auth/auth-shell";
import RegisterForm from "../../components/auth/register-form";

export const metadata = {
  title: "Register | EWU ResearchHub",
  description: "Create a student account for EWU ResearchHub.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      alternateHref="/login"
      alternateLinkText="Log in"
      alternatePrompt="Already have an account?"
      description="Create a profile to discover expertise and connect with research peers."
      title="Join the community"
    >
      <RegisterForm />
    </AuthShell>
  );
}
