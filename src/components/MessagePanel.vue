<template>
  <q-btn
    title="messages"
    :icon="loadIcon(globalIcons['ring'])"
    round
    flat
    dense
  >
    <q-menu
      :offset="[0, 10]"
      anchor="bottom right"
      self="top right"
      :max-height="'none'"
    >
      <q-card style="width: 360px">
        <!-- 头部 -->
        <q-card-section>
          <div class="row items-center justify-between">
            <span>通知</span>

            <q-btn flat dense color="primary" @click="readRows">
              {{ $t("action.readAll") }}
            </q-btn>
          </div>
        </q-card-section>

        <q-separator />

        <!-- 消息滚动区域 -->
        <q-scroll-area style="height: 350px">
          <q-list separator>
            <q-item
              v-for="(row, index) in rows"
              :key="row.id ?? index"
              clickable
              v-ripple
              @click="
                $router.push({
                  path: '/messages/inbox',
                  query: { messageId: row.id }
                })
              "
            >
              <q-item-section>
                <q-item-label>
                  {{ row.title }}

                  <q-chip size="xs" square color="primary" text-color="white">
                    {{ row.type }}
                  </q-chip>
                </q-item-label>

                <q-item-label caption lines="2">
                  {{ row.body }}
                </q-item-label>

                <q-item-label caption>
                  {{
                    row.publishedAt
                      ? date.formatDate(row.publishedAt, "YYYY-MM-DD HH:mm:ss")
                      : "-"
                  }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-scroll-area>

        <!-- 底部 -->
        <q-card-actions vertical>
          <q-btn outline color="primary" to="/messages/inbox"> 查看全部 </q-btn>
        </q-card-actions>
      </q-card>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import {
  readAllMessageInbox,
  retrieveMessageInboxs
} from "@/api/messages/inbox";
import type { Filter, Message, MessageInbox, Pagination } from "@/types";
import { date } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { globalIcons } from "@/constants";
import { loadIcon } from "@/utils";

const rows = ref<Array<Message>>([]);
const filter = reactive<Filter<MessageInbox>>({
  status: { op: "eq", value: "UNREAD" }
});

const pagination = ref({
  descending: true,
  page: 1,
  rowsPerPage: 5
});

onMounted(async () => {
  await onRequest();
});

/**
 * 查询列表
 */
async function onRequest() {
  const { page, rowsPerPage, descending } = pagination.value;

  const params: Pagination = {
    page,
    size: rowsPerPage,
    descending
  };

  try {
    const res = await retrieveMessageInboxs(params, filter);

    rows.value = [...res.data.content]
      .sort((a: MessageInbox, b: MessageInbox) =>
        date.getDateDiff(
          b.message.publishedAt,
          a.message.publishedAt,
          "seconds"
        )
      )
      .map((item: MessageInbox) => item.message);
  } catch {
    rows.value = [];
  }
}

/**
 * read all
 */
async function readRows() {
  await readAllMessageInbox();
  await onRequest();
}
</script>
