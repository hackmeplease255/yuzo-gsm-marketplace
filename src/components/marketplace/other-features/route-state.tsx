import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
export function PageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="container page-content page-intro">
      <h1>Unable to load this page</h1>
      <p className="error-message">
        {error instanceof Error ? error.message : "Please try again."}
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}
export function PageNotFound() {
  return (
    <div className="container page-intro page-content">
      <h1>Service not found</h1>
      <Button asChild className="mt-6">
        <Link to="/services">Browse services</Link>
      </Button>
    </div>
  );
}
