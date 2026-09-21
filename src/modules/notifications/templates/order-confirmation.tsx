import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";

export function OrderConfirmationEmail({
  orderNumber,
  items,
  totalFormatted,
}: {
  orderNumber: string;
  items: { name: string; quantity: number; totalFormatted: string }[];
  totalFormatted: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>Votre commande {orderNumber} est confirmée</Preview>
      <Body style={{ backgroundColor: "#f4f4f2", fontFamily: "Helvetica, Arial, sans-serif" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "32px", borderRadius: "16px", maxWidth: "480px" }}>
          <Heading style={{ fontSize: "20px" }}>Merci pour votre commande</Heading>
          <Text style={{ color: "#6b6b6f" }}>
            Votre commande <strong>{orderNumber}</strong> est confirmée. Voici un récapitulatif :
          </Text>
          <Hr />
          {items.map((item, i) => (
            <Text key={i} style={{ fontSize: "14px" }}>
              {item.name} × {item.quantity} — {item.totalFormatted}
            </Text>
          ))}
          <Hr />
          <Text style={{ fontWeight: 700 }}>Total : {totalFormatted}</Text>
          <Text style={{ color: "#6b6b6f", fontSize: "12px", marginTop: "24px" }}>NXT — More than clothes.</Text>
        </Container>
      </Body>
    </Html>
  );
}
