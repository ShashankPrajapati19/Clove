export async function uploadToIPFS(file) {

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(
    "https://api.pinata.cloud/pinning/pinFileToIPFS",
    {
      method: "POST",
      headers: {
        pinata_api_key: "ae3c343ece15d5585c46",
        pinata_secret_api_key: "d4c06f26c0702b3319440b77d051eae45e6cb3cc11e3d0fa6916dd5684215ce5"
      },
      body: formData
    }
  );

  const data = await res.json();

  return data.IpfsHash;
}