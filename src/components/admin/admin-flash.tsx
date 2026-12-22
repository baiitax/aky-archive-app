export function AdminFlash({ status, error }: { status?: string | null; error?: string | null }) {
  return (
    <>
      {status ? (
        <div className="alert alert-success" role="alert">
          {status}
        </div>
      ) : null}
      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}
    </>
  );
}
