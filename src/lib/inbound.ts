import Inbound, { verifyWebhookFromHeaders } from "inboundemail";

const globalForInbound = globalThis as unknown as {
  inbound: InstanceType<typeof Inbound> | undefined;
};

export const inbound =
  globalForInbound.inbound ??
  new Inbound({ apiKey: process.env.INBOUND_API_KEY ?? "" });

if (process.env.NODE_ENV !== "production") {
  globalForInbound.inbound = inbound;
}

export async function sendReply(params: {
  emailId: string;
  from: string;
  text: string;
}) {
  return inbound.emails.reply(params.emailId, {
    from: params.from,
    text: params.text,
  });
}

export async function createEmailAddress(address: string) {
  return inbound.emailAddresses.create({
    address,
    domainId: process.env.INBOUND_DOMAIN_ID ?? "",
    endpointId: process.env.INBOUND_ENDPOINT_ID,
  });
}

export async function deleteEmailAddress(address: string) {
  const list = await inbound.emailAddresses.list();
  const found = list.data.find(
    (a: { address: string }) => a.address === address
  );
  if (found) {
    await inbound.emailAddresses.delete(found.id);
  }
}

export async function verifyWebhook(headers: Headers): Promise<boolean> {
  try {
    return await verifyWebhookFromHeaders(headers, inbound);
  } catch {
    return false;
  }
}
