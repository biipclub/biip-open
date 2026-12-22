-- De onde veio o pedido de Pix da call: limita checkouts por IP, não só por email (que é digitado livre).
ALTER TABLE donations ADD COLUMN ip TEXT;
CREATE INDEX donations_ip ON donations (ip, created_at);
-- O banner do pitch só sobe depois do Pix pago, com o token que só quem abriu o checkout recebeu (aqui fica o hash).
ALTER TABLE donations ADD COLUMN banner_token TEXT;
