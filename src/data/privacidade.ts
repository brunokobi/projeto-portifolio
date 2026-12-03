// Política de privacidade do portfólio (brunokobi.tech). Usada na página /privacidade e no HTML gerado no build.
// Links no formato [texto](https://...), o mesmo dos posts do blog.

export const PRIVACIDADE_ATUALIZADA = "2026-12-03";

export interface SecaoPrivacidade {
  titulo: string;
  paragrafos: string[];
}

export const PRIVACIDADE: SecaoPrivacidade[] = [
  {
    titulo: "Quem é o responsável",
    paragrafos: [
      "Este site (brunokobi.tech) é o portfólio pessoal de Bruno Kobi Valadares de Amorim, desenvolvedor em Serra (ES). Para qualquer assunto de privacidade, use o botão **Contato** no menu do site.",
    ],
  },
  {
    titulo: "O que é coletado e para quê",
    paragrafos: [
      "**Formulário de contato:** nome, e-mail e mensagem. Ficam guardados num banco de dados (Supabase) e passam por uma automação que envia a resposta por e-mail. São usados só para responder a você.",
      "**Conversa com o JARVIS:** o texto que você digita vai para o agente do assistente, que roda numa automação (n8n) em servidor próprio, e pode ficar nos registros de execução dessa automação. Se você usar o microfone, o áudio é enviado para transcrição (Whisper) e a resposta falada é gerada (Piper), os dois em servidor próprio.",
      "**Estatísticas de visita:** o site registra eventos de uso (página aberta, abertura do contato, do chat ou do mapa, clique em links) com país e cidade aproximados, obtidos pelo endereço IP. Esses avisos são enviados só para o autor, para saber quais partes do site são usadas.",
      "**Localização:** o globo e a barra de clima pedem a localização do navegador, só com a sua permissão, para mostrar onde você está e a previsão do tempo. Sem permissão, usam uma localização aproximada pelo IP (ipapi.co), também usada para escolher o idioma na primeira visita.",
    ],
  },
  {
    titulo: "Armazenamento no navegador",
    paragrafos: [
      "O site guarda preferências no armazenamento local do seu navegador (idioma, som ligado ou desligado, camadas do globo) e uma cópia temporária dos dados de satélites. Isso não é usado para rastrear você e pode ser apagado nas configurações do navegador.",
    ],
  },
  {
    titulo: "Serviços de terceiros",
    paragrafos: [
      "O site é hospedado na Netlify. Para montar o globo e o mapa, o seu navegador acessa diretamente serviços públicos, como ArcGIS (Esri), CelesTrak, USGS e NASA. Como em qualquer acesso pela internet, esses serviços recebem o seu endereço IP e seguem as próprias políticas de privacidade.",
    ],
  },
  {
    titulo: "Publicidade (Google AdSense)",
    paragrafos: [
      "Este domínio é cadastrado no Google AdSense. O portfólio em si não exibe anúncios hoje; eles aparecem no subdomínio [empresas.brunokobi.tech](https://empresas.brunokobi.tech/), que tem a própria política de privacidade.",
      "Fornecedores terceiros, incluindo o Google, usam cookies para exibir anúncios com base nas visitas anteriores do usuário a este e a outros sites. Com os cookies de publicidade, o Google e os parceiros dele podem exibir anúncios com base nas visitas a este site e/ou a outros sites na internet.",
      "Você pode desativar a publicidade personalizada nas [Configurações de anúncios do Google](https://adssettings.google.com/) e ver como o Google usa os dados dos sites parceiros em [policies.google.com/technologies/partner-sites](https://policies.google.com/technologies/partner-sites). Também é possível desativar cookies de outros fornecedores em [www.aboutads.info](https://www.aboutads.info/choices/).",
    ],
  },
  {
    titulo: "Compartilhamento",
    paragrafos: [
      "Os dados não são vendidos nem cedidos para outras finalidades. Só passam pelos serviços citados acima, que operam o site.",
    ],
  },
  {
    titulo: "Seus direitos (LGPD)",
    paragrafos: [
      "Você pode pedir a qualquer momento a confirmação, o acesso, a correção ou a exclusão dos seus dados pessoais, pelo botão **Contato** no menu do site.",
    ],
  },
  {
    titulo: "Alterações",
    paragrafos: [
      "Esta política pode ser atualizada quando o site mudar. A data da última atualização fica no topo da página.",
    ],
  },
];
