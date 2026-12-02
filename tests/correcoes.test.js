import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { migrar, limparBanco, encerrar } from '../src/database/db.js';

const app = criarApp();

// Data AAAA-MM-DD de hoje + N dias, em horário local
function hojeMais(dias) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

describe('correções — filtro por tipo e validação de tipo', () => {
  beforeEach(async () => {
    await migrar();
    await limparBanco();
  });

  afterAll(async () => {
    await encerrar();
  });

  it('ignora espaços em volta do tipo filtrado', async () => {
    await request(app).post('/api/doacoes').send({ tipo: 'Arroz', quantidade: '5', validade: hojeMais(30) });
    const res = await request(app).get('/api/doacoes?tipo=%20arroz%20');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('filtro só com espaços lista todas as disponíveis', async () => {
    await request(app).post('/api/doacoes').send({ tipo: 'Arroz', quantidade: '5', validade: hojeMais(30) });
    await request(app).post('/api/doacoes').send({ tipo: 'Feijão', quantidade: '2', validade: hojeMais(30) });
    const res = await request(app).get('/api/doacoes?tipo=%20%20');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('recusa tipo que não é texto com mensagem clara', async () => {
    const res = await request(app)
      .post('/api/doacoes')
      .send({ tipo: 123, quantidade: '5', validade: hojeMais(30) });
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('O tipo de alimento deve ser um texto');
  });
});

describe('correções — aceite concorrente (H3, critério de corrida)', () => {
  beforeEach(async () => {
    await migrar();
    await limparBanco();
  });

  afterAll(async () => {
    await encerrar();
  });

  it('com duas ONGs aceitando ao mesmo tempo, só uma recebe sucesso', async () => {
    const criada = await request(app)
      .post('/api/doacoes')
      .send({ tipo: 'Sopa', quantidade: '4', validade: hojeMais(30) });
    const id = criada.body.id;

    // Dispara as duas requisições antes de esperar qualquer resposta
    const [a, b] = await Promise.all([
      request(app).post(`/api/doacoes/${id}/aceitar`).send({ ong: 'ONG A' }),
      request(app).post(`/api/doacoes/${id}/aceitar`).send({ ong: 'ONG B' }),
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 400]);
    const perdedora = a.status === 400 ? a : b;
    expect(perdedora.body.erro).toMatch(/não está mais disponível/);

    const aceitas = await request(app).get('/api/doacoes/aceitas');
    expect(aceitas.body.filter(d => d.id === id)).toHaveLength(1);
  });
});