import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface PaymentConfirmationRequest {
  guestName: string;
  guestEmail: string;
  propertyName: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  totalAmount: number;
  bookingId: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      guestName, 
      guestEmail, 
      propertyName, 
      roomName, 
      checkIn, 
      checkOut, 
      totalAmount,
      bookingId 
    }: PaymentConfirmationRequest = await req.json();

    console.log("Sending payment confirmation email to:", guestEmail);

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-icon { font-size: 48px; margin-bottom: 10px; }
          .booking-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .detail-row:last-child { border-bottom: none; }
          .label { color: #666; }
          .value { font-weight: 600; color: #333; }
          .total { font-size: 24px; color: #059669; font-weight: bold; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="success-icon">✅</div>
            <h1 style="margin: 0;">Payment Confirmed!</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Your booking is now complete</p>
          </div>
          <div class="content">
            <p>Dear ${guestName},</p>
            <p>Great news! We have received your payment and your booking is now confirmed. Here are your booking details:</p>
            
            <div class="booking-details">
              <div class="detail-row">
                <span class="label">Booking ID</span>
                <span class="value">${bookingId.slice(0, 8).toUpperCase()}</span>
              </div>
              <div class="detail-row">
                <span class="label">Property</span>
                <span class="value">${propertyName}</span>
              </div>
              <div class="detail-row">
                <span class="label">Room Type</span>
                <span class="value">${roomName}</span>
              </div>
              <div class="detail-row">
                <span class="label">Check-in</span>
                <span class="value">${new Date(checkIn).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              <div class="detail-row">
                <span class="label">Check-out</span>
                <span class="value">${new Date(checkOut).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              <div class="detail-row">
                <span class="label">Total Paid</span>
                <span class="value total">₹${totalAmount.toLocaleString()}</span>
              </div>
            </div>
            
            <p>We look forward to hosting you! If you have any questions, please don't hesitate to contact us.</p>
            
            <div class="footer">
              <p>Thank you for choosing BapusVilla!</p>
              <p style="font-size: 12px; color: #999;">This is an automated email. Please do not reply directly to this message.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "BapusVilla <onboarding@resend.dev>",
        to: [guestEmail],
        subject: "Payment Confirmed - Your Booking is Complete!",
        html: emailHtml,
      }),
    });

    const data = await res.json();
    
    if (!res.ok) {
      console.error("Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("Email sent successfully:", data);

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-payment-confirmation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
