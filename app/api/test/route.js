// GET method
export async function GET() {
  return Response.json({
    message: "GET request successful",
    method: "GET",
    timestamp: new Date().toISOString(),
  });
}

// POST method
export async function POST(request) {
  try {
    const body = await request.json();
    return Response.json({
      message: "POST request successful",
      method: "POST",
      receivedData: body,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({
      message: "POST request successful (no body)",
      method: "POST",
      timestamp: new Date().toISOString(),
    });
  }
}

// PUT method
export async function PUT(request) {
  try {
    const body = await request.json();
    return Response.json({
      message: "PUT request successful",
      method: "PUT",
      receivedData: body,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({
      message: "PUT request successful (no body)",
      method: "PUT",
      timestamp: new Date().toISOString(),
    });
  }
}

// DELETE method
export async function DELETE() {
  return Response.json({
    message: "DELETE request successful",
    method: "DELETE",
    timestamp: new Date().toISOString(),
  });
}

export async function OPTIONS() {
  return new Response(null, { status: 204 }); // no body, just say "ok"
}
