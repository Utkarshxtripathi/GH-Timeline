import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class ResendEmailService {
  private readonly resend: Resend;
  private readonly fromEmail: string;

  constructor(@Inject(ConfigService) private readonly configService: ConfigService) {
    this.resend = new Resend(configService.getOrThrow<string>("RESEND_API_KEY"));
    this.fromEmail = configService.getOrThrow<string>("RESEND_FROM_EMAIL");
  }

  async sendEmail(input: SendEmailInput): Promise<{ id: string }> {
    const response = await this.resend.emails.send({
      from: this.fromEmail,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return { id: response.data?.id ?? "unknown" };
  }
}
