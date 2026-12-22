-- Projetos são de founders de verdade. Os projetos de demonstração criados pelo
-- biipo (u_biipo) saem da listagem. Estrelas desses projetos somem junto (ON DELETE CASCADE).
DELETE FROM projects WHERE owner_id = 'u_biipo';
