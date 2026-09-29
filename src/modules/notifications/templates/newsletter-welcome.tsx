import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";

export function NewsletterWelcomeEmail({
  code,
  percent,
  unsubscribeUrl,
}: {
  code: string;
  percent: number;
  unsubscribeUrl: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{`Votre code -${percent}% vous attend`}</Preview>
      <Body style={{ backgroundColor: "#f4f4f2", fontFamily: "Helvetica, Arial, sans-serif" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "32px", borderRadius: "16px", maxWidth: "480px" }}>
          <Heading style={{ fontSize: "20px" }}>Bienvenue chez NXT</Heading>
          <Text style={{ color: "#6b6b6f" }}>
            Merci de vous être inscrit·e. Voici votre code personnel, à usage unique, pour votre première commande :
          </Text>
          <Text
            style={{
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "2px",
              textAlign: "center",
              border: "1px dashed #000000",
              borderRadius: "10px",
              padding: "14px",
              margin: "16px 0",
            }}
          >
            {code}
          </Text>
          <Text style={{ color: "#6b6b6f", fontSize: "13px" }}>
            -{percent}% sur votre première commande, à saisir dans le panier.
          </Text>
          <Hr />
          <Text style={{ color: "#8a8a8e", fontSize: "12px" }}>
            NXT — More than clothes.
            <br />
            Vous recevez cet email car vous vous êtes inscrit·e à la newsletter NXT.{" "}
            <a href={unsubscribeUrl} style={{ color: "#8a8a8e" }}>
              Se désinscrire
            </a>
            .
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
