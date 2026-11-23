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
        from: "Akawo <support@giftahub.com>",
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
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #0b1f3a; margin: 0; font-size: 24px;">${associationName}</h2>
        <p style="color: #64748b; font-size: 14px; margin-top: 6px;">Powered by Akawo Contribution Management</p>
      </div>
      <div style="padding: 20px; background-color: #f8fafc; border-radius: 8px; margin-bottom: 24px;">
        <h3 style="color: #1e293b; margin-top: 0;">You're Invited to Join!</h3>
        <p style="color: #475569; line-height: 1.6; font-size: 15px;">
          <strong>${inviterName}</strong> has invited you to join <strong>${associationName}</strong> as an active member to manage your contributions, track group activities, and access financial statements.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${inviteUrl}" style="background-color: #0b1f3a; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Accept Invitation & Register</a>
        </div>
        <p style="color: #94a3b8; font-size: 12px; margin-bottom: 0; text-align: center;">
          This invitation link is unique, single-use, and expires in 72 hours.
        </p>
      </div>
      <div style="text-align: center; color: #94a3b8; font-size: 12px;">
        If you did not request this invitation, please ignore this email.
      </div>
    </div>
  `;
}
