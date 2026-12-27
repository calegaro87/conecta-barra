-- Troca obrigatoria da senha temporaria (admins de bairro provisionados).
ALTER TABLE resident_credentials ADD COLUMN mustChangePassword BOOLEAN NOT NULL DEFAULT FALSE;
