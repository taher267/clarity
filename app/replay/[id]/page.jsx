import ReplayClient from "./replay-client";

export default function ReplayPage({ params }) {
  return (
    <main style={{ padding: 24 }}>
      <h1>Replay: {params.id}</h1>
      <ReplayClient sessionId={params.id} />
    </main>
  );
}
