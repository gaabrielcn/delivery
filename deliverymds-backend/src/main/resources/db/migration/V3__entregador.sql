-- Entregador: quem saiu com o pedido. O nome fica guardado mesmo se o login for removido depois.
ALTER TABLE pedido ADD COLUMN entregador_id BIGINT REFERENCES usuario (id) ON DELETE SET NULL;
ALTER TABLE pedido ADD COLUMN entregador_nome VARCHAR(120);
CREATE INDEX idx_pedido_entregador ON pedido (entregador_id);
