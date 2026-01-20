#  Painel Administrativo P3Trip

Este sistema web é o painel administrativo responsável por manipular os dados da aplicação mobile **P3Trip**. 

O **P3Trip** é um aplicativo mobile desenvolvido para facilitar a descoberta e o agendamento de pacotes de viagens, saindo da cidade de Piripiri. A plataforma permite que usuários explorem roteiros turísticos, comparem opções, visualizem detalhes dos destinos e realizem agendamentos.

**Código Fonte do App Mobile:** [https://github.com/larissaNa/P3Trip.git](https://github.com/larissaNa/P3Trip.git)

---

## Funcionalidades

O Painel Administrativo oferece um conjunto de ferramentas para gerenciar o conteúdo do aplicativo P3Trip:

*   **Gestão de Viagens**:
    *   **Cadastrar**: Criação de novos pacotes de viagem com informações detalhadas (título, descrição, destino, preço, datas).
    *   **Editar**: Atualização de informações de viagens existentes.
    *   **Excluir**: Remoção de viagens, incluindo a limpeza automática das imagens associadas no storage.
*   **Gerenciamento de Mídia**:
    *   Upload de múltiplas imagens para cada viagem.
    *   Visualização e remoção de imagens específicas.
*   **Filtros e Busca**:
    *   Filtragem de viagens por destino, faixa de preço e palavra-chave.
*   **Notificações** (Backend/Integração):
    *   Disparo de notificações push para os usuários do app mobile ao cadastrar novas viagens (via integração com Supabase Edge Functions e Expo Push API).

---

## Edge Functions (Envio de Notificações)

O projeto utiliza **Supabase Edge Functions** para enviar notificações push para o app mobile.

*   **Função:** `send-push-notification`
*   **Localização:** `supabase/functions/send-push-notification/index.ts`
*   **Funcionamento:**
    1.  O serviço `NotificationService` no frontend invoca a função.
    2.  A função recebe a lista de mensagens (tokens, título, corpo, dados).
    3.  A função encaminha a requisição para a **Expo Push API**.
    4.  A Expo se encarrega de entregar a notificação via FCM (Android) ou APNs (iOS).

Para deployar a função:
```bash
npx supabase functions deploy send-push-notification
```

## Configuração do App Mobile (P3Trip)

Para que as notificações apareçam corretamente no app mobile (com título, descrição e redirecionamento), é necessário configurar o **Google Firebase (FCM)** e o **Handler de Notificações**.

### 1. Firebase (google-services.json)
Para builds de produção no Android, o Expo necessita das credenciais do Firebase Cloud Messaging.
*   Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
*   Adicione um app Android com o mesmo `package` do seu app Expo.
*   Baixe o arquivo `google-services.json`.
*   Coloque-o na raiz do projeto mobile e referencie no `app.json`:
    ```json
    "android": {
      "googleServicesFile": "./google-services.json"
    }
    ```

### 2. Handler e Redirecionamento
No código do app mobile, certifique-se de:
*   Configurar o `NotificationHandler` para exibir alertas mesmo com o app aberto.
*   Adicionar um `addNotificationResponseReceivedListener` para ler o `data.travelId` e navegar para a tela de detalhes.

---

##  Arquitetura

O projeto foi desenvolvido seguindo o padrão arquitetural **MVVM (Model-View-ViewModel)**, organizado da seguinte forma:

*   **Model (`src/model`)**: Responsável pela lógica de negócios e acesso a dados. Contém as Entidades, Repositórios (comunicação com Supabase) e Serviços (regras de negócio).
*   **View (`src/view`)**: Camada de apresentação. Contém os componentes React que formam a interface do usuário (UI), construídos com Tailwind CSS e Shadcn/ui.
*   **ViewModel (`src/viewmodel`)**: Intermediário entre a View e o Model. Gerencia o estado da tela e processa as ações do usuário antes de chamar os serviços.

Essa separação garante um código mais limpo, testável e fácil de manter.

---

##  Estratégia de Testes

A estratégia de testes adotada no projeto visa garantir a confiabilidade tanto das regras de negócio quanto da interface do usuário.

### Distribuição e Justificativa

1.  **Testes Unitários (`__tests__/repositories`, `__tests__/services`)**:
    *   **Foco**: Validar a lógica de negócios isolada e as operações de dados.
    *   **Justificativa**: São rápidos de executar e essenciais para garantir que funções individuais (como cálculos, filtros e chamadas de API simuladas) funcionem corretamente antes de serem integradas. Utilizamos `Jest` com mocks para isolar dependências externas como o Supabase.

2.  **Testes de Integração (`__tests__/integration`)**:
    *   **Foco**: Validar a comunicação entre as camadas (View ↔ ViewModel ↔ Service ↔ Repository).
    *   **Justificativa**: Garantem que os componentes funcionam bem em conjunto. Verificamos se uma ação na interface (ex: submeter formulário) dispara corretamente a lógica no ViewModel, que por sua vez chama o Serviço e persiste os dados. Utilizamos `React Testing Library` para simular a interação do usuário.

---

## Diagrama de Caso de Uso

![Diagrama de Caso de Uso](src/assests/Administrador–Painel-Web.drawio.png)

Este diagrama representa um **caso de uso do Painel Web do Administrador**. Nele, o ator **Administrador** pode **cadastrar**, **editar** e **excluir viagens**.

*   Ao **cadastrar uma viagem**, o sistema permite **fazer upload de imagens** e **enviar notificações push**.
*   Quando o administrador **exclui uma viagem**, o sistema também realiza a **exclusão das imagens associadas no storage**, garantindo a limpeza dos dados relacionados.

---

##  Tecnologias Utilizadas

*   **React** (Vite)
*   **TypeScript**
*   **Tailwind CSS**
*   **Shadcn/ui** (Componentes de UI)
*   **Supabase** (Backend as a Service: Database, Storage, Auth)
*   **Jest** & **React Testing Library** (Testes)

## Como Executar

### Pré-requisitos
*   Node.js instalado.
*   Conta no Supabase.
*   Supabase CLI instalado (opcional, mas recomendado para Edge Functions).

### Passos
1.  Clone o repositório.
2.  Instale as dependências:
    ```bash
    npm install
    ```
3.  Configure as variáveis de ambiente:
    *   Crie um arquivo `.env` na raiz.
    *   Adicione suas credenciais:
        ```env
        VITE_SUPABASE_URL=sua_url_supabase
        VITE_SUPABASE_ANON_KEY=sua_chave_anonima
        ```
4.  Execute o projeto:
    ```bash
    npm run dev
    ```
5.  (Opcional) Para deployar as Edge Functions:
    ```bash
    npx supabase login
    npx supabase functions deploy send-push-notification
    ```
6.  Para rodar os testes:
    ```bash
    npm test
    ```
---

##  Autores

*   **Larissa Souza do Nascimento** [2024116TADS0027] - [GitHub](https://github.com/larissaNa)
*   **Maria Isabelly de Brito Rodrigues** [2024116TADS0020] - [GitHub](https://github.com/Isabellybrt)
*   **Luis Guilherme Sampaio Fontenele** [2024116TADS0031] - [GitHub](https://github.com/Luis-Sampaio1)
*   **Júlio Cerqueira Pires** [2024116TADS0004] - [GitHub](https://github.com/julioCerqueira-git)
*   **Vanessa Pereira Cunha** [2024116TADS0023] - [GitHub](https://github.com/vanessapereiracunha)
