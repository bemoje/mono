import { Hono } from 'hono'
import { describeRoute } from 'hono-openapi'
import { resolver } from 'hono-openapi'
import z from 'zod'
import { validator as zValidator } from 'hono-openapi'
// Validation for query parameters, eg - `/hello?name=John`
const querySchema = z.object({
  name: z.string().optional(),
})
// Validation for response body, eg - `"Hello, John!"`
const responseSchema = z.string()

const successResponseSchema = z.object({
  message: z.string(),
})

const errorResponseSchema = z.object({
  error: z.object({
    status: z.number(),
    statusText: z.string(),
    message: z.string(),
  }),
})

export const tenantsRouter = new Hono()

  //

  .put(
    '/',
    describeRoute({
      responses: {
        200: {
          description: 'Success',
          content: {
            'application/json': {
              schema: resolver(z.string()),
            },
          },
        },

        400: {
          description: 'Bad Request',
          content: {
            'application/json': {
              schema: resolver(errorResponseSchema),
            },
          },
        },

        500: {
          description: 'Internal Server Error',
          content: {
            'application/json': {
              schema: resolver(errorResponseSchema),
            },
          },
        },
      },
    }),
    zValidator(
      'query',
      z.object({
        name: z.string().optional(),
      })
    ),
    (c) => {
      const query = c.req.valid('query')
      return c.text(`Hello ${query?.name ?? 'Hono'}!`)
    }
  )

  //
  .get(
    '/',
    describeRoute({
      responses: {
        200: {
          description: 'Successful response',
          content: {
            'application/json': {
              schema: resolver(responseSchema),
            },
          },
        },
      },
    }),
    zValidator('query', querySchema),
    (c) => {
      const query = c.req.valid('query')
      return c.text(`Hello ${query?.name ?? 'Hono'}!`)
    }
  )
