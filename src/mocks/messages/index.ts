import { http, HttpResponse } from "msw";
import { SERVER_URL } from "@/constants";
import type { Message, MessageTarget } from "@/types";
import { applyFilters, randomInt } from "../util";

export const datas: Message[] = [];
const targets: MessageTarget[] = [];

for (let i = 1; i < 6; i++) {
  targets.push({
    id: i,
    name: "Target_" + i
  });
}

for (let i = 1; i < 18; i++) {
  const random = randomInt(3);
  const scope = ["ALL", "USER", "GROUP", "ROLE"][randomInt(4)] || "ALL";
  const row: Message = {
    id: i,
    title: "The message title_" + i,
    scope: scope,
    type:
      ["系统公告", "部门通知", "全员信", "通知"][randomInt(4)] || "系统公告",
    sender: "admin",
    targets:
      scope === "ALL"
        ? []
        : random > 0
          ? targets.filter((_, index) => index < randomInt(5))
          : [],
    status: ["DRAFT", "PUBLISHED", "REVOKED"][random] || "DRAFT",
    body: "This is the message body, Do you know what append with the system, it'is very nice, do you like it?",
    publishedAt: random === 1 ? new Date() : null
  };
  datas.push(row);
}

export const messagesHandlers = [
  http.get(`/api${SERVER_URL.MESSAGE}/:id`, ({ params }) => {
    const { id } = params;
    if (id) {
      const filtered = datas.find(item => item.id === Number(id));
      return HttpResponse.json(filtered);
    } else {
      return HttpResponse.json();
    }
  }),
  http.get(`/api${SERVER_URL.MESSAGE}`, ({ request }) => {
    const url = new URL(request.url);
    const page = url.searchParams.get("page");
    const size = url.searchParams.get("size");

    const filtersStr = url.searchParams.get("filters");
    const filtered = applyFilters(datas, filtersStr);

    // Construct a JSON response with the list of all Row
    // as the response body.
    const data = {
      content: filtered.slice(
        Number(page) * Number(size),
        (Number(page) + 1) * Number(size)
      ),
      page: {
        totalElements: filtered.length
      }
    };

    return HttpResponse.json(data);
  }),
  http.post(`/api${SERVER_URL.MESSAGE}`, async ({ request }) => {
    // Read the intercepted request body as JSON.
    const newData = (await request.json()) as Message;

    // Push the new Row to the map of all Row.
    datas.push(newData);

    // Don't forget to declare a semantic "201 Created"
    // response and send back the newly created Row!
    return HttpResponse.json(newData, { status: 201 });
  }),
  http.put(`/api${SERVER_URL.MESSAGE}/:id`, async ({ params, request }) => {
    const { id } = params;
    // Read the intercepted request body as JSON.
    const newData = (await request.json()) as Message;

    if (id && newData) {
      // Don't forget to declare a semantic "201 Created"
      // response and send back the newly created Row!
      return HttpResponse.json({ ...newData, id: id }, { status: 202 });
    } else {
      return HttpResponse.error();
    }
  }),
  http.patch(`/api${SERVER_URL.MESSAGE}/:id/publish`, ({ params }) => {
    const { id } = params;
    if (id) {
      return HttpResponse.json(true);
    } else {
      return HttpResponse.error();
    }
  }),
  http.patch(`/api${SERVER_URL.MESSAGE}/:id/revoke`, ({ params }) => {
    const { id } = params;
    if (id) {
      return HttpResponse.json(true);
    } else {
      return HttpResponse.error();
    }
  }),
  http.patch(`/api${SERVER_URL.MESSAGE}/:id`, ({ params }) => {
    const { id } = params;
    if (id) {
      return HttpResponse.json(true);
    } else {
      return HttpResponse.error();
    }
  }),
  http.delete(`/api${SERVER_URL.MESSAGE}/:id`, ({ params }) => {
    // All request path params are provided in the "params"
    // argument of the response resolver.
    const { id } = params;

    // Let's attempt to grab the Row by its ID.
    const deletedData = datas.filter(item => item.id === Number(id));

    // Respond with a "404 Not Found" response if the given
    // Row ID does not exist.
    if (!deletedData) {
      return new HttpResponse(null, { status: 404 });
    }

    // Delete the Row from the "allRow" map.
    datas.pop();

    // Respond with a "200 OK" response and the deleted Row.
    return HttpResponse.json();
  })
];
