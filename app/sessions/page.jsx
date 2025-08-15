async function getSessions() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/sessions/all`,
    { cache: "no-store" }
  );
  return res.json();
}

export default async function SessionsPage() {
  const data = await getSessions();
  const sessions = data?.sessions || [];

  return (
    <main style={{ padding: 24 }}>
      <h1>Sessions</h1>
      {!sessions.length ? (
        <p>No sessions yet.</p>
      ) : (
        <ul>
          {sessions.map((id) => (
            <li key={id}>
              <a href={`/replay/${id}`}>{id}</a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

// async function getSessions() {
//   const res = await fetch(
//     `${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/sessions`,
//     { cache: "no-store" }
//   );
//   return res.json();
// }

// export default async function SessionsPage() {
//   const data = await getSessions();
//   const sessions = data?.sessions || [];

//   return (
//     <main style={{ padding: 24 }}>
//       <h1>Sessions</h1>
//       {!sessions.length ? (
//         <p>No sessions yet.</p>
//       ) : (
//         <ul>
//           {sessions.map((id) => (
//             <li key={id}>
//               <a href={`/replay/${id}`}>{id}</a>
//             </li>
//           ))}
//         </ul>
//       )}
//     </main>
//   );
// }
