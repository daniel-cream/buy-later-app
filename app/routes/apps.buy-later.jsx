import { json } from "@react-router/node";
import { authenticate } from "../shopify.server";

export async function loader({ request }) {
  const { admin } = await authenticate.public.appProxy(request);

  const url = new URL(request.url);
  const customerId = url.searchParams.get("logged_in_customer_id");

  if (!customerId) {
    return json({ items: [] });
  }

  const response = await admin.graphql(
    `#graphql
    query GetBuyLaterList($customerId: ID!) {
      customer(id: $customerId) {
        metafield(namespace: "custom", key: "buy_later_list") {
          value
        }
      }
    }`,
    { variables: { customerId: `gid://shopify/Customer/${customerId}` } }
  );

  const { data } = await response.json();
  const metafield = data?.customer?.metafield;
  const exists = metafield != null;

  try {
    return json({ items: metafield?.value ? JSON.parse(metafield.value) : [], exists });
  } catch {
    return json({ items: [], exists });
  }
}

export async function action({ request }) {
  const { admin } = await authenticate.public.appProxy(request);

  const url = new URL(request.url);
  const customerId = url.searchParams.get("logged_in_customer_id");

  if (!customerId) {
    return json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const { items } = body;

  const response = await admin.graphql(
    `#graphql
    mutation UpdateBuyLaterList($input: CustomerInput!) {
      customerUpdate(input: $input) {
        customer { id }
        userErrors { field message }
      }
    }`,
    {
      variables: {
        input: {
          id: `gid://shopify/Customer/${customerId}`,
          metafields: [
            {
              namespace: "custom",
              key: "buy_later_list",
              type: "json",
              value: JSON.stringify(items),
            },
          ],
        },
      },
    }
  );

  const { data } = await response.json();
  const errors = data?.customerUpdate?.userErrors;

  if (errors?.length) {
    return json({ error: errors[0].message }, { status: 400 });
  }

  return json({ success: true });
}
