const {onCall, HttpsError} = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

const REGION = "us-central1";
const ALERT_RECIPIENT_ROLES = ["Admin", "Administrador", "Procuradoria"];

/**
 * Creates a private panic alert and notifies the Procuradoria and admins.
 * @param {object} request Callable request
 * @return {Promise<object>} Created alert metadata
 */
exports.createPanicAlert = onCall({region: REGION}, async (request) => {
  if (!request.auth) {
    throw new HttpsError(
        "unauthenticated", "Entre no aplicativo para pedir ajuda.",
    );
  }

  const rawLatitude = request.data && request.data.latitude;
  const rawLongitude = request.data && request.data.longitude;
  const latitude = rawLatitude == null ? null : Number(rawLatitude);
  const longitude = rawLongitude == null ? null : Number(rawLongitude);
  const hasLocation = latitude !== null && longitude !== null &&
      Number.isFinite(latitude) && Number.isFinite(longitude);
  if ((rawLatitude != null && !Number.isFinite(latitude)) ||
      (rawLongitude != null && !Number.isFinite(longitude)) ||
      ((rawLatitude == null) !== (rawLongitude == null)) ||
      (hasLocation && (Math.abs(latitude) > 90 || Math.abs(longitude) > 180))) {
    throw new HttpsError("invalid-argument", "Localização inválida.");
  }

  const db = admin.firestore();
  const userRef = db.collection("users").doc(request.auth.uid);
  const userSnapshot = await userRef.get();
  const user = userSnapshot.data() || {};
  const alertRef = db.collection("panic-alerts").doc();
  const mapsUrl = hasLocation ?
    `https://www.google.com/maps?q=${latitude},${longitude}` : "";
  const createdAt = admin.firestore.FieldValue.serverTimestamp();

  await alertRef.set({
    userId: request.auth.uid,
    nome: String(
        user.nome || user.name || user.displayName || "Usuário do aplicativo",
    ).slice(0, 160),
    email: String(user.email || request.auth.token.email || "").slice(0, 254),
    telefone: String(user.telefone || user.phone || "").slice(0, 40),
    latitude: hasLocation ? latitude : null,
    longitude: hasLocation ? longitude : null,
    mapsUrl,
    status: "Novo",
    origem: "botao-panico",
    createdAt,
    updatedAt: createdAt,
  });

  const usersSnapshot = await db.collection("users")
      .where("tipo", "in", ALERT_RECIPIENT_ROLES).get();
  const recipients = new Map(usersSnapshot.docs.map((doc) => (
    [doc.id, doc.data()]
  )));

  let batch = db.batch();
  let writes = 0;
  for (const [userId, recipient] of recipients) {
    const notificationRef = db.collection("notifications")
        .doc(`panic-alert_${alertRef.id}_${userId}`);
    batch.set(notificationRef, {
      userId,
      targetUserId: userId,
      userEmail: String(recipient.email || ""),
      tituloNotification: "Alerta de pânico — Procuradoria da Mulher",
      descricaoNotification: "Um pedido urgente de ajuda foi registrado. " +
        "Acesse o painel seguro da Procuradoria.",
      message: "Um pedido urgente de ajuda foi registrado. " +
        "Acesse o painel seguro da Procuradoria.",
      source: "panic-alert",
      canal: "app",
      protocolo: alertRef.id,
      read: false,
      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      data: {
        module: "procuradoria",
        type: "panic_alert",
        alertId: alertRef.id,
        screen: "AdminProcuradoria",
      },
    });
    writes += 1;
    if (writes === 450) {
      await batch.commit();
      batch = db.batch();
      writes = 0;
    }
  }
  if (writes > 0) await batch.commit();

  console.info("Alerta de pânico registrado e encaminhado", {
    alertId: alertRef.id,
    requesterId: request.auth.uid,
    recipients: recipients.size,
  });
  return {
    ok: true,
    alertId: alertRef.id,
    notifiedUsers: recipients.size,
    mapsUrl,
  };
});
