// Cole este trecho dentro do fetch(request, env) do seu Cloudflare Worker
const url = new URL(request.url);

if (url.pathname === "/b2-url") {
  const fileName = (url.searchParams.get("file") || "").replace(/^\/+/, "");
  const keyId = "00578a44f29ec1a5e37a024cf3542d0cd908d2892a";
  const appKey = "61a721819869";
  const bucketName = "louvores";

  const basic = btoa(`${keyId}:${appKey}`);
  const authRes = await fetch("https://api.backblazeb2.com/b2api/v2/b2_authorize_account", {
    headers: { Authorization: `Basic ${basic}` }
  });
  if (!authRes.ok) {
    return new Response(JSON.stringify({ error: `B2 auth ${authRes.status}` }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  }
  const authData = await authRes.json();

  const dlRes = await fetch(`${authData.apiUrl}/b2api/v2/b2_get_download_authorization`, {
    method: "POST",
    headers: {
      Authorization: authData.authorizationToken,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      bucketId: authData.allowed.bucketId,
      fileNamePrefix: "",
      validDurationInSeconds: 86400
    })
  });
  const dlData = await dlRes.json();
  const encodedPath = fileName.split("/").map(encodeURIComponent).join("/");
  const signedUrl = `${authData.downloadUrl}/file/${encodeURIComponent(bucketName)}/${encodedPath}?Authorization=${encodeURIComponent(dlData.authorizationToken)}`;

  return new Response(JSON.stringify({ url: signedUrl }), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
  });
}