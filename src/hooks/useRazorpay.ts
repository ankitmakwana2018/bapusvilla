import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { loadRazorpay } from "@/lib/razorpayLoader";

interface RazorpayOptions {
  amount: number;
  bookingId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  propertyName: string;
  onSuccess?: (paymentId: string) => void;
  onFailure?: (error: string) => void;
  onDismiss?: () => void;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export function useRazorpay() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const initiatePayment = useCallback(async (options: RazorpayOptions) => {
    setIsLoading(true);

    try {
      // Load Razorpay script
      await loadRazorpay();

      // Create order
      const { data: orderData, error: orderError } = await supabase.functions.invoke(
        "create-razorpay-order",
        {
          body: {
            amount: options.amount,
            currency: "INR",
            receipt: options.bookingId,
            notes: {
              booking_id: options.bookingId,
              guest_name: options.guestName,
              property_name: options.propertyName,
            },
          },
        }
      );

      if (orderError || !orderData) {
        if (orderError instanceof FunctionsHttpError) {
          const details = await orderError.context.json().catch(() => null);
          throw new Error(details?.error || details?.message || orderError.message);
        }
        throw new Error(orderError?.message || "Failed to create payment order");
      }

      // Open Razorpay checkout
      const razorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "BapusVilla",
        description: `Booking for ${options.propertyName}`,
        order_id: orderData.orderId,
        prefill: {
          name: options.guestName,
          email: options.guestEmail,
          contact: options.guestPhone || "",
        },
        theme: {
          color: "#0f766e",
        },
        handler: async (response: any) => {
          try {
            // Verify payment
            const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
              "verify-razorpay-payment",
              {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  booking_id: options.bookingId,
                },
              }
            );

            if (verifyError || !verifyData?.success) {
              throw new Error(verifyError?.message || "Payment verification failed");
            }

            toast({
              title: "Payment Successful",
              description: "Your booking has been confirmed!",
            });

            options.onSuccess?.(response.razorpay_payment_id);
          } catch (error: any) {
            console.error("Payment verification error:", error);
            toast({
              title: "Payment Verification Failed",
              description: error.message,
              variant: "destructive",
            });
            options.onFailure?.(error.message);
          }
        },
        modal: {
          ondismiss: () => {
            setIsLoading(false);
            options.onDismiss?.();
          },
        },
      };

      const razorpay = new window.Razorpay(razorpayOptions);
      razorpay.on("payment.failed", (response: any) => {
        console.error("Payment failed:", response.error);
        toast({
          title: "Payment Failed",
          description: response.error.description || "Payment could not be processed",
          variant: "destructive",
        });
        options.onFailure?.(response.error.description);
      });
      razorpay.open();
    } catch (error: any) {
      console.error("Payment initiation error:", error);
      toast({
        title: "Payment Error",
        description: error.message,
        variant: "destructive",
      });
      options.onFailure?.(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  return { initiatePayment, isLoading };
}
