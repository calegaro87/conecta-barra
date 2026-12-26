import * as db from "./db";
import { hashPassword } from "./auth-helpers";
import { existsSync, readFileSync } from "fs";

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 42);
}

export async function provisionNeighborhoodAdminsFromEnv() {
  const secretPath = "/etc/secrets/neighborhood-admin-credentials.json";
  const raw = process.env.NEIGHBORHOOD_ADMIN_CREDENTIALS_JSON?.trim() || (existsSync(secretPath) ? readFileSync(secretPath, "utf8").trim() : "");
  if (!raw) return { enabled: false, created: 0, existing: 0, updated: 0 };
  let items: { neighborhood: string; username: string; password: string }[];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("o valor precisa ser uma lista");
    items = parsed.map((item: any, index: number) => {
      const neighborhood = typeof item?.neighborhood === "string" ? item.neighborhood.trim() : "";
      const username = typeof item?.username === "string" ? item.username.trim().toLowerCase() : "";
      const password = typeof item?.password === "string" ? item.password : "";
      if (!neighborhood || !username || !password) throw new Error(`item ${index + 1} incompleto`);
      return { neighborhood, username, password };
    });
  } catch (error) {
    throw new Error(`NEIGHBORHOOD_ADMIN_CREDENTIALS_JSON inválido: ${error instanceof Error ? error.message : String(error)}`);
  }
  let created = 0, existing = 0, updated = 0;
  for (const item of items) {
    const credential = await db.getResidentCredentialByUsername(item.username);
    if (credential) {
      existing += 1;
      // Contas presidente.* listadas: sincroniza a senha temporária sempre,
      // mesmo se mustChangePassword estiver false (criadas antes da coluna),
      // e marca troca obrigatória no primeiro acesso.
      if (item.username.startsWith("presidente.")) {
        await db.updateTemporaryResidentPassword(credential.userId, await hashPassword(item.password));
        updated += 1;
      }
      continue;
    }
    const openId = `admin_bairro_${slug(item.neighborhood)}`;
    await db.upsertUser({ openId, name: `Presidente — ${item.neighborhood}`, loginMethod: "local-neighborhood-admin", role: "admin", residentStatus: "approved", lastSignedIn: new Date() });
    const user = await db.getUserByOpenId(openId);
    if (!user) throw new Error(`não foi possível criar a conta de ${item.neighborhood}`);
    await db.createResidentCredential({ userId: user.id, username: item.username, passwordHash: await hashPassword(item.password), address: `Administração do bairro ${item.neighborhood}`, neighborhood: item.neighborhood, phone: "00000000000", sex: "prefer_not_to_say", email: null, emailVerifiedAt: new Date(), mustChangePassword: true });
    created += 1;
  }
  console.log(`[Provisionamento] contas administrativas por bairro: ${created} criadas, ${existing} já existentes, ${updated} senhas temporárias atualizadas.`);
  return { enabled: true, created, existing, updated };
}
