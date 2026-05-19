import { SignIn } from "@clerk/clerk-react";

export function SignInPage() {
  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" />
    </div>
  );
}
