-- O personagem de cada pessoa (JSON com as peças). NULL: usa a foto, ou o castelinho sem nada.
ALTER TABLE users ADD COLUMN outfit TEXT;
