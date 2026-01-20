import { supabase } from "@/infra/supabase";
import { Viagem } from "@/model/entities/Viagem";

type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: string;
};

async function enviarParaExpo(messages: ExpoMessage[]) {
  try {
    console.log("🚀 Enviando notificações via Supabase Edge Function...");
    const { data, error } = await supabase.functions.invoke("send-push-notification", {
      body: { messages },
    });

    if (error) {
      console.error("❌ Erro ao invocar Edge Function:", error);
      // Fallback log para debugging
      if (error instanceof Error) {
        console.error("Detalhes do erro:", error.message);
      }
      return;
    }

    console.log("✅ Resposta da Expo Push API (via Edge Function):", data);
  } catch (error) {
    console.error("❌ Erro inesperado ao contatar Edge Function:", error);
  }
}

export const NotificationService = {
  async registrarToken(token: string) {
    try {
      const { error } = await supabase
        .from("push_tokens")
        .upsert(
          {
            token,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "token" }
        );

      if (error) {
        console.error("❌ Erro ao salvar token push:", error);
      } else {
        console.log("✅ Token push salvo/atualizado com sucesso:", token);
      }
    } catch (err) {
      console.error("❌ Erro inesperado ao salvar token:", err);
    }
  },

  async listarTokens(): Promise<string[]> {
    try {
      // Debug: Check authentication status
      const { data: { session } } = await supabase.auth.getSession();
      console.log("🔍 [NotificationService] Current session user:", session?.user?.id || "No user");

      const { data, error, count } = await supabase
        .from("push_tokens")
        .select("token", { count: "exact" });

      if (error) {
        console.error("❌ Erro ao buscar tokens:", error);
        return [];
      }

      console.log(`🔍 [NotificationService] Query result - Data length: ${data?.length}, Count: ${count}`);

      if (!data || data.length === 0) {
        console.log("📭 Nenhum dispositivo registrado para receber notificação.");
        // If count > 0 but data is empty, it's definitely RLS (though usually count is also filtered by RLS)
        // If both are 0 but table has rows, it's RLS.
        return [];
      }

      return data
        .map((row: { token: string }) => row.token)
        .filter(Boolean);
    } catch (err) {
      console.error("❌ Erro inesperado ao listar tokens:", err);
      return [];
    }
  },

  async enviarNotificacoes(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, unknown>
  ) {
    if (!tokens || tokens.length === 0) {
      console.log("📭 Nenhum token recebido para envio de notificação.");
      return;
    }

    const messages: ExpoMessage[] = tokens.map((token) => ({
      to: token,
      sound: "default",
      title,
      body,
      data,
    }));

    await enviarParaExpo(messages);
  },

  async notificarNovaViagem(viagem: Viagem) {
    try {
      console.log("🔔 Iniciando envio de notificações para nova viagem...");

      const tokens = await NotificationService.listarTokens();

      if (!tokens || tokens.length === 0) {
        return;
      }

      const title = "Nova viagem disponível!";
      const nomeViagem = viagem.titulo || viagem.destino || "Nova Viagem";
      const body = `Confira a nova viagem: ${nomeViagem}`;

      console.log("Preparando notificação:", { title, body, viagemId: viagem.id });

      const data = {
        type: "NEW_TRAVEL",
        travelId: viagem.id,
      };

      await NotificationService.enviarNotificacoes(tokens, title, body, data);
    } catch (err) {
      console.error("❌ Erro inesperado ao enviar notificações:", err);
    }
  },

  enviarParaExpo,
};
