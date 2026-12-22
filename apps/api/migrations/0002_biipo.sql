INSERT INTO users (id, handle, name, clay, pose, role, bio, onboarded, joined_at)
VALUES ('u_biipo', 'biipo', 'biipo', 'mustard', 'waving', 'admin', 'o castelinho que cuida de tudo', 1, 1792533600000);

INSERT INTO events (id, kind, title, description, starts_at, duration, host_id, room_id, weekly, created_at)
VALUES ('e_tersaas', 'tersaas', 'terça de saas', 'o club inteiro na mesma sala: pitch, feedback e quadro de ideias.', 1792533600000, 120, 'u_biipo', 'r_tersaas', 1, 1792533600000);

INSERT INTO rooms (id, title, kind, event_id, opened_by, created_at, updated_at)
VALUES ('r_tersaas', 'terça de saas', 'tersaas', 'e_tersaas', 'u_biipo', 1792533600000, 1792533600000);

INSERT INTO desks (id, name, description, vibe, pose, host_id, created_at)
VALUES ('d_foco', 'mesa do foco', 'câmera ligada, microfone mudo, pomodoro de 50.', 'foco', 'writing', 'u_biipo', 1792533600000);

INSERT INTO rooms (id, title, kind, opened_by, created_at, updated_at)
VALUES ('d_foco', 'mesa do foco', 'cowork', 'u_biipo', 1792533600000, 1792533600000);
