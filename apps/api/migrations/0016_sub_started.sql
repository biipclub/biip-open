-- Selo de assinante: precisamos saber desde quando a pessoa assina (a cada mês, um selo novo).
-- updated_at muda a cada webhook/renovação, então guardamos o início à parte. Linhas criadas pelo
-- painel admin (biip-painel) podem vir sem started_at: a leitura cai pra updated_at.
ALTER TABLE subscriptions ADD COLUMN started_at INTEGER;
-- O club abriu em 26/10/2026, ninguém renovou ainda: updated_at ≈ início.
UPDATE subscriptions SET started_at = updated_at WHERE started_at IS NULL;
-- expires_at/days: em produção vieram do painel admin (biip-painel), fora das migrations, antes desta
-- migration rodar lá. Ficam aqui só pra bancos novos (dev local) terem a mesma forma: o acesso lê expires_at.
ALTER TABLE subscriptions ADD COLUMN expires_at INTEGER;
ALTER TABLE subscriptions ADD COLUMN days INTEGER;
