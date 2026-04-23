import { unauthenticated } from '@app/shopify.server';
import { GqlProductSchema, GqlReviewsMetafieldSchema } from '@typing/shopify';
import { gql } from 'graphql-request';

export async function getProducts(ids: string[], shop: string) {
  const { admin } = await unauthenticated.admin(shop);

  const query = gql`
    query Products($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          id
          title
          description
          handle
          status
          updatedAt
          publishedAt
          featuredImage {
            ...SizedImage
          }
          images(first: 5, sortKey: POSITION) {
            edges {
              node {
                ...SizedImage
              }
            }
          }
          variants(first: 100) {
            edges {
              node {
                id
                title
                price
                compareAtPrice
                image {
                  ...SizedImage
                }
              }
            }
          }
        }
      }
    }

    fragment SizedImage on Image {
      id
      altText
      originalSrc: url
    }
  `;

  const response = await admin.graphql(query, { variables: { ids } });

  interface Response {
    data: { nodes: Array<unknown> };
  }

  const rawProducts = (await response.json()) as Response;
  return rawProducts.data.nodes.map((raw) => GqlProductSchema.parse(raw));
}

export async function getReviewsMetafields(ids: string[], shop: string) {
  const { admin } = await unauthenticated.admin(shop);

  const query = gql`
    query Metafields($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          id
          metafields(
            first: 2
            keys: ["reviews.rating", "reviews.rating_count"]
          ) {
            nodes {
              key
              value
            }
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query, { variables: { ids } });
  const raw = (await response.json()) as {
    data: { nodes: unknown[] };
  };

  return raw.data.nodes
    .map((node) =>
      GqlReviewsMetafieldSchema.transform((item) => ({
        id: item.id,
        metafields: item.metafields.nodes,
      })).parse(node),
    )
    .reduce(
      (acc, item) => {
        acc[item.id] = item.metafields;
        return acc;
      },
      {} as Record<string, { key: string; value: string }[]>,
    );
}
