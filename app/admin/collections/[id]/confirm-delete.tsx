'use client';

export function ConfirmDelete({ id, action }: { id: number; action: (form: FormData) => void }) {
  return (
    <form action={action} className="danger" onSubmit={(e) => { if (!confirm('Delete this collection? Its assets stay.')) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button>Delete collection</button>
    </form>
  );
}
