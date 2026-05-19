import { SignUp } from "@clerk/clerk-react";

export function SignUpPage() {
  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <SignUp path="/sign-up" routing="path" signInUrl="/sign-in" />
    </div>
  );
}
