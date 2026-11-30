interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<{ success: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[Email Service] RESEND_API_KEY is not configured. Email will be logged to console only.");
    console.log(`[Email Preview] To: ${to} | Subject: ${subject}`);
    return { success: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: "UTUEGO <support@giftahub.com>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[Email Service Error]", errText);
      return { success: false, error: errText };
    }

    return { success: true };
  } catch (err: any) {
    console.error("[Email Service Exception]", err);
    return { success: false, error: err?.message || "Failed to send email" };
  }
}

export function generateInvitationEmail(associationName: string, inviteUrl: string, inviterName: string): string {
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const safeAssociationName = escapeHtml(associationName);
  const safeInviterName = escapeHtml(inviterName);
  const safeInviteUrl = escapeHtml(inviteUrl);

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Invitation from ${safeAssociationName}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: Arial, Helvetica, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9;">
          <tr>
            <td align="center" style="padding: 40px 16px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width: 100%; max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
                <tr>
                  <td style="background-color: #0b1f3a; padding: 28px 36px; text-align: center;">
                    <div style="color: #ffffff; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">UTUEGO</div>
                    <div style="color: #a8b8cc; font-size: 13px; margin-top: 6px;">Contribution Management</div>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 40px 36px 20px; text-align: center;">
                    <div style="width: 56px; height: 56px; margin: 0 auto 18px; background-color: #eaf2ff; border-radius: 50%; color: #2563eb; font-size: 26px; line-height: 56px; font-weight: 700;">&#8599;</div>
                    <h1 style="margin: 0 0 10px; color: #0f172a; font-size: 28px; line-height: 36px;">You're invited!</h1>
                    <p style="margin: 0; color: #64748b; font-size: 15px; line-height: 24px;">
                      Join <strong style="color: #334155;">${safeAssociationName}</strong> on UTUEGO
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 12px 36px 36px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
                      <tr>
                        <td style="padding: 24px;">
                          <p style="margin: 0 0 16px; color: #475569; font-size: 15px; line-height: 24px;">
                            <strong style="color: #0f172a;">${safeInviterName}</strong> has invited you to become an active member of <strong style="color: #0f172a;">${safeAssociationName}</strong>.
                          </p>
                          <p style="margin: 0; color: #475569; font-size: 15px; line-height: 24px;">
                            Accept the invitation to manage your contributions, participate in group activities, and access financial records.
                          </p>
                        </td>
                      </tr>
                    </table>

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" style="padding: 28px 0 18px;">
                          <a href="${safeInviteUrl}" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 15px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 700;">
                            Accept Invitation
                          </a>
                        </td>
                      </tr>
                    </table>

                    <p style="margin: 0; color: #94a3b8; font-size: 12px; line-height: 20px; text-align: center;">
                      This is a unique, single-use invitation link.<br>
                      It expires in 72 hours.
                    </p>

                    <div style="height: 1px; background-color: #e2e8f0; margin: 28px 0 20px;"></div>

                    <p style="margin: 0; color: #94a3b8; font-size: 12px; line-height: 20px; text-align: center;">
                      If you did not expect this invitation, you can safely ignore this email.
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 36px; text-align: center;">
                    <p style="margin: 0; color: #64748b; font-size: 12px; line-height: 18px;">
                      &copy; UTUEGO Contribution Management
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

export function generateSubscriptionConfirmationEmail(
  recipientName: string,
  associationName: string,
  planName: string,
  amount: number,
  currency: string,
  reference: string,
  periodStart: Date,
  periodEnd: Date,
  channel: string
): string {
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);

  const formatAmount = (value: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      minimumFractionDigits: 2,
    }).format(value);

  const safeRecipientName = escapeHtml(recipientName);
  const safeAssociationName = escapeHtml(associationName);
  const safePlanName = escapeHtml(planName);
  const safeReference = escapeHtml(reference);
  const safeChannel = escapeHtml(channel);

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Subscription activated</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: Arial, Helvetica, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9;">
          <tr>
            <td align="center" style="padding: 40px 16px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width: 100%; max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
                <tr>
                  <td style="background-color: #0b1f3a; padding: 28px 36px; text-align: center;">
                    <div style="color: #ffffff; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">UTUEGO</div>
                    <div style="color: #a8b8cc; font-size: 13px; margin-top: 6px;">Contribution Management</div>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 40px 36px 16px; text-align: center;">
                    <div style="width: 62px; height: 62px; margin: 0 auto 18px; background-color: #dcfce7; border-radius: 50%; color: #16a34a; font-size: 32px; line-height: 62px; font-weight: 700;">&#10003;</div>
                    <h1 style="margin: 0 0 10px; color: #0f172a; font-size: 28px; line-height: 36px;">Payment confirmed!</h1>
                    <p style="margin: 0; color: #64748b; font-size: 15px; line-height: 24px;">
                      Congratulations, ${safeRecipientName}
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 16px 36px 36px;">
                    <p style="margin: 0 0 20px; color: #475569; font-size: 15px; line-height: 24px; text-align: center;">
                      Your <strong style="color: #0f172a;">${safePlanName}</strong> subscription for <strong style="color: #0f172a;">${safeAssociationName}</strong> is now active.
                    </p>

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
                      <tr>
                        <td style="padding: 8px 24px;">
                          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="padding: 13px 0; color: #64748b; font-size: 13px;">Plan</td>
                              <td align="right" style="padding: 13px 0; color: #0f172a; font-size: 13px; font-weight: 700;">${safePlanName}</td>
                            </tr>
                            <tr>
                              <td style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #64748b; font-size: 13px;">Amount paid</td>
                              <td align="right" style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #0f172a; font-size: 13px; font-weight: 700;">${formatAmount(amount)}</td>
                            </tr>
                            <tr>
                              <td style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #64748b; font-size: 13px;">Active from</td>
                              <td align="right" style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #0f172a; font-size: 13px; font-weight: 700;">${formatDate(periodStart)}</td>
                            </tr>
                            <tr>
                              <td style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #64748b; font-size: 13px;">Expires on</td>
                              <td align="right" style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #16a34a; font-size: 13px; font-weight: 700;">${formatDate(periodEnd)}</td>
                            </tr>
                            <tr>
                              <td style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #64748b; font-size: 13px;">Payment method</td>
                              <td align="right" style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #0f172a; font-size: 13px; font-weight: 700; text-transform: capitalize;">${safeChannel}</td>
                            </tr>
                            <tr>
                              <td style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #64748b; font-size: 13px;">Reference</td>
                              <td align="right" style="border-top: 1px solid #e2e8f0; padding: 13px 0; color: #0f172a; font-size: 12px; font-weight: 700;">${safeReference}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <div style="height: 1px; background-color: #e2e8f0; margin: 28px 0 20px;"></div>
                    <p style="margin: 0; color: #94a3b8; font-size: 12px; line-height: 20px; text-align: center;">
                      Your unlimited member access is ready. Thank you for choosing UTUEGO.
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 36px; text-align: center;">
                    <p style="margin: 0; color: #64748b; font-size: 12px; line-height: 18px;">
                      &copy; UTUEGO Contribution Management
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}
