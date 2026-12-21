import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CANCELLATION_TIERS } from "@/lib/cancellationPolicy";

const CancellationRefund = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-4xl font-bold text-foreground mb-2">Cancellation & Refund Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated on Dec 28th 2025</p>
          
          <div className="prose prose-lg max-w-none text-foreground/90 space-y-6">
            <h2 className="text-2xl font-semibold text-foreground">Booking cancellations</h2>
            <p>You can cancel a booking from My Bookings. The refund depends on how long before check-in you cancel:</p>
            <ul className="list-disc pl-6 space-y-2">
              {CANCELLATION_TIERS.map(tier => (
                <li key={tier.percentage}><span className="font-medium">{tier.when}:</span> {tier.refund}.</li>
              ))}
            </ul>

            <p>
              BAPUSVILLA believes in helping its customers as far as possible, and has therefore a liberal cancellation policy. Under this policy:
            </p>
            
            <ul className="list-disc pl-6 space-y-4">
              <li>
                Cancellations will be considered only if the request is made within 9-15 days of placing the order. However, the cancellation request may not be entertained if the orders have been communicated to the vendors/merchants and they have initiated the process of shipping them.
              </li>
              
              <li>
                BAPUSVILLA does not accept cancellation requests for perishable items like flowers, eatables etc. However, refund/replacement can be made if the customer establishes that the quality of product delivered is not good.
              </li>
              
              <li>
                In case of receipt of damaged or defective items please report the same to our Customer Service team. The request will, however, be entertained once the merchant has checked and determined the same at his own end. This should be reported within 9-15 days of receipt of the products.
              </li>
              
              <li>
                In case you feel that the product received is not as shown on the site or as per your expectations, you must bring it to the notice of our customer service within 9-15 days of receiving the product. The Customer Service Team after looking into your complaint will take an appropriate decision.
              </li>
              
              <li>
                In case of complaints regarding products that come with a warranty from manufacturers, please refer the issue to them.
              </li>
              
              <li>
                In case of any Refunds approved by the BAPUSVILLA, it'll take 9-15 days for the refund to be processed to the end customer.
              </li>
            </ul>
            
            <div className="mt-12 p-6 bg-muted/50 rounded-lg">
              <h3 className="text-xl font-semibold text-foreground mb-4">Need Help?</h3>
              <p className="text-muted-foreground">
                For any questions regarding cancellations or refunds, please contact our customer service team. We're here to help you with any concerns.
              </p>
              <div className="mt-4">
                <p className="text-sm text-muted-foreground">
                  <strong>Address:</strong> Behind Arcanzela Bar & Restaurant, NIO Circle, Dona Paua, Panjaji, North Goa GOA 403004
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default CancellationRefund;
