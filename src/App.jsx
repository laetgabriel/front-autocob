import { useState, useEffect, useCallback } from "react";

const FONT_LINK = "https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap";

const INK = "#22261F";
const PAPER = "#FBFAF5";
const LINE = "#DEDACB";
const TEAL = "#0F6E56";
const TEAL_BG = "#E1F0EA";
const AMBER = "#8A5A0B";
const AMBER_BG = "#F6EBD6";
const CORAL = "#A5321F";
const CORAL_BG = "#F6E2DC";

const DEFAULT_API_URL = "https://autocob.up.railway.app";

function hojeBrasilISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function diffDays(dueDateStr) {
  const [ay, am, ad] = hojeBrasilISO().split("-").map(Number);
  const [by, bm, bd] = dueDateStr.split("-").map(Number);
  const hojeUTC = Date.UTC(ay, am - 1, ad);
  const dueUTC = Date.UTC(by, bm - 1, bd);
  return Math.round((hojeUTC - dueUTC) / 86400000);
}

function statusFor(days) {
  if (days > 0) return { label: `${days} dia${days > 1 ? "s" : ""} em atraso`, color: CORAL, bg: CORAL_BG, key: "atrasado" };
  if (days === 0) return { label: "Vence hoje", color: AMBER, bg: AMBER_BG, key: "hoje" };
  if (days >= -3) return { label: `Vence em ${-days} dia${-days > 1 ? "s" : ""}`, color: AMBER, bg: AMBER_BG, key: "em_breve" };
  return { label: "Em dia", color: TEAL, bg: TEAL_BG, key: "em_dia" };
}

function money(v) {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function defaultMessage(c, days) {
  return `Olá, ${c.nome}! Passando para lembrar que a parcela de ${money(c.valor)} venceu há ${days} dia${days > 1 ? "s" : ""} (vencimento ${new Date(c.vencimento + "T00:00:00").toLocaleDateString("pt-BR")}). Poderia regularizar o pagamento? Qualquer dúvida, estou à disposição.`;
}

const API_STORAGE_KEY = "painel-cobranca-api-url";

export default function PainelCobranca() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [clientes, setClientes] = useState(null);
  const [connError, setConnError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nome: "", telefone: "", valor: "", vencimento: "" });
  const [preview, setPreview] = useState(null);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(API_STORAGE_KEY);
    if (saved) setApiUrl(saved);
  }, []);

  const carregarClientes = useCallback(async (url) => {
    try {
      const resp = await fetch(`${url}/clientes`);
      if (!resp.ok) throw new Error(`status ${resp.status}`);
      const data = await resp.json();
      setClientes(data);
      setConnError(null);
    } catch (e) {
      setConnError("Não consegui conectar no servidor. Confira se ele está rodando (npm start) e se o endereço abaixo está certo.");
      setClientes([]);
    }
  }, []);

  useEffect(() => {
    carregarClientes(apiUrl);
  }, [apiUrl, carregarClientes]);

  function salvarApiUrl(novaUrl) {
    setApiUrl(novaUrl);
    localStorage.setItem(API_STORAGE_KEY, novaUrl);
  }

  async function addCliente(e) {
    e.preventDefault();
    if (!form.nome || !form.valor || !form.vencimento) return;
    try {
      const resp = await fetch(`${apiUrl}/clientes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!resp.ok) throw new Error();
      await carregarClientes(apiUrl);
      setForm({ nome: "", telefone: "", valor: "", vencimento: "" });
      setShowForm(false);
    } catch (e) {
      setConnError("Não consegui salvar o cliente novo. Confira a conexão com o servidor.");
    }
  }

  async function removeCliente(id) {
    try {
      await fetch(`${apiUrl}/clientes/${id}`, { method: "DELETE" });
      await carregarClientes(apiUrl);
    } catch (e) {
      setConnError("Não consegui remover o cliente. Confira a conexão com o servidor.");
    }
  }

  async function toggleEnviado(id, atual) {
    try {
      await fetch(`${apiUrl}/clientes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enviado: !atual }),
      });
      await carregarClientes(apiUrl);
    } catch (e) {
      setConnError("Não consegui atualizar o status. Confira a conexão com o servidor.");
    }
  }

  async function rodarRotinaAutomatica() {
    setRunning(true);
    try {
      const resp = await fetch(`${apiUrl}/rotina-cobranca`, { method: "POST" });
      const resultado = await resp.json();
      await carregarClientes(apiUrl);
      setLastRun({
        qtd: resultado.enviados || 0,
        falhas: resultado.falhas || 0,
        hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (e) {
      setConnError("Não consegui rodar a rotina de cobrança. Confira a conexão com o servidor.");
    }
    setRunning(false);
  }

  const rows = (clientes || [])
    .map((c) => ({ ...c, days: diffDays(c.vencimento), status: statusFor(diffDays(c.vencimento)) }))
    .sort((a, b) => b.days - a.days);

  const totalAtrasado = rows.filter((r) => r.days > 0).reduce((s, r) => s + r.valor, 0);
  const qtdAtrasado = rows.filter((r) => r.days > 0).length;

  return (
    <div style={{ fontFamily: "Inter, sans-serif", color: INK, background: PAPER, padding: "1.75rem", borderRadius: 14 }}>
      <link rel="stylesheet" href={FONT_LINK} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "1.5rem", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "Newsreader, serif", fontWeight: 600, fontSize: 26, margin: 0 }}>Painel de cobrança</h1>
          <p style={{ fontSize: 13, color: "#6B6A5E", margin: "4px 0 0" }}>
            {qtdAtrasado} parcela{qtdAtrasado !== 1 ? "s" : ""} em atraso · {money(totalAtrasado)} pendente{qtdAtrasado !== 1 ? "s" : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={rodarRotinaAutomatica}
            disabled={running}
            style={{
              background: CORAL, color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px",
              fontSize: 13, fontWeight: 500, cursor: running ? "default" : "pointer", fontFamily: "Inter, sans-serif",
              opacity: running ? 0.7 : 1,
            }}
          >
            {running ? "Enviando cobranças…" : "Rodar cobrança do dia"}
          </button>
          <button
            onClick={() => setShowForm((s) => !s)}
            style={{
              background: INK, color: PAPER, border: "none", borderRadius: 8, padding: "9px 16px",
              fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "Inter, sans-serif",
            }}
          >
            {showForm ? "Fechar" : "+ Novo cliente"}
          </button>
          <button
            onClick={() => setShowApiConfig((s) => !s)}
            style={ghostBtn}
            title="Endereço do servidor"
          >
            ⚙ Servidor
          </button>
        </div>
      </div>

      {showApiConfig && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: "1.25rem", padding: "10px 14px", border: `1px solid ${LINE}`, borderRadius: 10, background: "#fff", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: "#6B6A5E" }}>Endereço do servidor:</span>
          <input
            defaultValue={apiUrl}
            onBlur={(e) => salvarApiUrl(e.target.value.trim())}
            style={{ ...inputStyle, flex: 1, minWidth: 200 }}
            placeholder="http://localhost:3333"
          />
        </div>
      )}

      {connError && (
        <div style={{ background: CORAL_BG, color: CORAL, fontSize: 13, padding: "10px 14px", borderRadius: 8, marginBottom: "1.25rem" }}>
          {connError}
        </div>
      )}

      {lastRun && !connError && (
        <div style={{ background: TEAL_BG, color: TEAL, fontSize: 13, padding: "8px 14px", borderRadius: 8, marginBottom: "1.25rem" }}>
          {lastRun.qtd > 0
            ? `${lastRun.qtd} mensagem${lastRun.qtd > 1 ? "s" : ""} enviada${lastRun.qtd > 1 ? "s" : ""} e marcada${lastRun.qtd > 1 ? "s" : ""} automaticamente às ${lastRun.hora}.`
            : `Nenhuma cobrança pendente às ${lastRun.hora}.`}
          {lastRun.falhas > 0 ? ` (${lastRun.falhas} falharam — verifique a conexão da Z-API)` : ""}
        </div>
      )}

      {showForm && (
        <form onSubmit={addCliente} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: "1.5rem", padding: "1rem", border: `1px solid ${LINE}`, borderRadius: 10, background: "#fff" }}>
          <input placeholder="Nome do cliente" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })}
            style={inputStyle} />
          <input placeholder="Telefone (55DDDNUMERO)" value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })}
            style={inputStyle} />
          <input placeholder="Valor da parcela" type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })}
            style={inputStyle} />
          <input type="date" value={form.vencimento} onChange={(e) => setForm({ ...form, vencimento: e.target.value })}
            style={inputStyle} />
          <button type="submit" style={{ ...inputStyle, background: TEAL, color: "#fff", border: "none", fontWeight: 500, cursor: "pointer" }}>
            Salvar
          </button>
        </form>
      )}

      {clientes === null ? (
        <p style={{ fontSize: 13, color: "#6B6A5E" }}>Carregando…</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {rows.map((c) => (
            <div key={c.id} style={{ border: `1px solid ${LINE}`, borderRadius: 10, background: "#fff", padding: "12px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ minWidth: 160 }}>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{c.nome}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6B6A5E" }}>{c.telefone || "sem telefone"}</p>
                </div>
                <p style={{ margin: 0, fontFamily: "JetBrains Mono, monospace", fontSize: 14, minWidth: 90, textAlign: "right" }}>{money(c.valor)}</p>
                <span style={{ background: c.status.bg, color: c.status.color, fontSize: 12, fontWeight: 500, padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" }}>
                  {c.status.label}
                </span>
                <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
                  {c.days > 0 && (
                    <button onClick={() => setPreview(c)} style={ghostBtn}>Ver mensagem</button>
                  )}
                  <button onClick={() => toggleEnviado(c.id, c.enviado)} style={c.enviado ? { ...ghostBtn, borderColor: TEAL, color: TEAL } : ghostBtn}>
                    {c.enviado ? "Enviada ✓" : "Marcar enviada"}
                  </button>
                  <button onClick={() => removeCliente(c.id)} style={{ ...ghostBtn, color: "#A5321F", borderColor: "#EAD7D1" }}>Remover</button>
                </div>
              </div>

              <div style={{ marginTop: 10, position: "relative", height: 6, background: "#EFECE0", borderRadius: 3 }}>
                <div style={{ position: "absolute", left: "50%", top: -3, bottom: -3, width: 1, background: "#B8B4A0" }} title="Vencimento" />
                <div
                  style={{
                    position: "absolute",
                    top: -3,
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    background: c.status.color,
                    left: `calc(50% + ${Math.max(-46, Math.min(46, c.days * 3))}% - 6px)`,
                  }}
                />
              </div>
            </div>
          ))}
          {rows.length === 0 && !connError && (
            <p style={{ fontSize: 13, color: "#6B6A5E" }}>Nenhum cliente cadastrado ainda.</p>
          )}
        </div>
      )}

      {preview && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }}
          onClick={() => setPreview(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, padding: "1.5rem", maxWidth: 380, width: "100%" }}>
            <p style={{ fontSize: 12, color: "#6B6A5E", margin: "0 0 6px", textTransform: "uppercase", letterSpacing: 0.5 }}>Prévia da mensagem · WhatsApp</p>
            <div style={{ background: "#EAF6E9", borderRadius: 8, padding: "12px 14px", fontSize: 14, lineHeight: 1.5 }}>
              {defaultMessage(preview, preview.days)}
            </div>
            <button onClick={() => setPreview(null)} style={{ marginTop: 14, ...ghostBtn }}>Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  border: `1px solid ${LINE}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, fontFamily: "Inter, sans-serif",
};

const ghostBtn = {
  border: `1px solid ${LINE}`, background: "#fff", borderRadius: 7, padding: "6px 10px", fontSize: 12,
  cursor: "pointer", color: INK, fontFamily: "Inter, sans-serif",
};
