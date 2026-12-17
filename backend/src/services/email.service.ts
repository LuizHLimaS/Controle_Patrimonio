import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({
  to,
  subject,
  html,
}: SendEmailParams) {
  const { data, error } = await resend.emails.send({
    from: "Controle Patrimonial <onboarding@resend.dev>",
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Erro ao enviar e-mail:", error);
    throw new Error("Não foi possível enviar o e-mail.");
  }

  return data;
}