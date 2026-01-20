import { NotificationService } from "../../src/model/services/NotificationService";
import { supabase } from "../../src/infra/supabase";

jest.mock("../../src/infra/supabase", () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe("NotificationService", () => {
  const mockSupabase = supabase as unknown as { from: jest.Mock };
  const globalWithFetch = global as unknown as { fetch: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    globalWithFetch.fetch = jest.fn();
  });

  describe("listarTokens", () => {
    it("deve retornar lista de tokens quando houver registros", async () => {
      const mockData = [
        { token: "ExponentPushToken[token1]" },
        { token: "ExponentPushToken[token2]" },
      ];

      const mockChain = {
        select: jest.fn().mockResolvedValue({
          data: mockData,
          error: null,
        }),
      };

      mockSupabase.from.mockReturnValue(mockChain);

      const result = await NotificationService.listarTokens();

      expect(mockSupabase.from).toHaveBeenCalledWith("push_token");
      expect(mockChain.select).toHaveBeenCalledWith("token");
      expect(result).toEqual([
        "ExponentPushToken[token1]",
        "ExponentPushToken[token2]",
      ]);
    });

    it("deve retornar array vazio e logar erro quando houver falha", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const mockChain = {
        select: jest.fn().mockResolvedValue({
          data: null,
          error: { message: "erro" },
        }),
      };

      mockSupabase.from.mockReturnValue(mockChain);

      const result = await NotificationService.listarTokens();

      expect(result).toEqual([]);
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe("enviarNotificacoes", () => {
    it("não deve chamar fetch quando lista de tokens estiver vazia", async () => {
      await NotificationService.enviarNotificacoes([], "Titulo", "Corpo");

      expect(globalWithFetch.fetch).not.toHaveBeenCalled();
    });

    it("deve chamar Expo Push API com payload correto", async () => {
      const tokens = ["ExponentPushToken[token1]", "ExponentPushToken[token2]"];
      const title = "Titulo";
      const body = "Corpo";
      const data = { type: "TESTE", travelId: "123" };

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: "OK",
        json: jest.fn().mockResolvedValue({ data: "ok" }),
      };

      globalWithFetch.fetch.mockResolvedValue(mockResponse as unknown as Response);

      await NotificationService.enviarNotificacoes(tokens, title, body, data);

      expect(globalWithFetch.fetch).toHaveBeenCalledWith(
        "https://exp.host/--/api/v2/push/send",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Accept-encoding": "gzip, deflate",
            "Content-Type": "application/json",
          },
          body: JSON.stringify([
            {
              to: "ExponentPushToken[token1]",
              sound: "default",
              title,
              body,
              data,
            },
            {
              to: "ExponentPushToken[token2]",
              sound: "default",
              title,
              body,
              data,
            },
          ]),
        }
      );
    });
  });
});
