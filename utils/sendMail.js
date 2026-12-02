import sgMail from "@sendgrid/mail";

export const sendEmail = async (response) => {
  const apiKey = process.env.SENDGRID_API_KEY;
  if (!apiKey) {
    throw new Error("SENDGRID_API_KEY is not configured");
  }

  sgMail.setApiKey(apiKey);

  const {
    name,
    countryCode,
    phone,
    email,
    selectedPackageName,
    selectedPackageSlug,
    date,
    noOfAdults,
    noOfChildren,
    message,
  } = response;

  const packageBaseUrl = "https://www.nikotravels.com/packages/";
  const packageName = selectedPackageName || "Not specified";
  const packageLink = selectedPackageSlug
    ? `${packageBaseUrl}${selectedPackageSlug}`
    : "N/A";

  const recipients = [
    "webdesigner@indocosmo.com",
    "sales@niko-inn.com",
    "digitalmarketing@indocosmo.com",
  ];

  const msg = {
    to: recipients,
    from: "webdesigner@indocosmo.com",
    subject: `New Enquiry from ${name}`,
    text: `
            Name: ${name}
            Phone: (${countryCode || ""}) ${phone}
            Email: ${email}
            Interested Package: ${packageName}
            Link to Pack: ${packageLink}
            Preferred Date: ${date}
            No of Adults: ${noOfAdults}
            No of Children: ${noOfChildren ?? 0}
            Message: ${message || ""}`,
  };

  await sgMail.send(msg);
  console.log(`Email sent to ${recipients.join(", ")}`);
};
