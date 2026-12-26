<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card class="full-width" style="max-width: 34em">
        <q-form @submit="onSubmit">
          <q-card-section>
            <div class="text-h6">{{
              form.id ? $t("action.modify") : $t("action.create")
            }}</div>
          </q-card-section>

          <q-card-section>
            <div class="row q-gutter-md">
              <q-input
                outlined
                dense
                v-model="form.username"
                :label="$t('label.username')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
              />
              <q-input
                outlined
                dense
                v-model="form.fullName"
                :label="$t('label.fullName')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
              />
            </div>

            <q-input
              outlined
              dense
              v-model="form.email"
              :label="$t('label.email')"
              lazy-rules
              type="email"
              :rules="[
                (val, rules) => rules.email(val) || $t('placeholder.inputText')
              ]"
            />
          </q-card-section>

          <q-separator />

          <q-card-actions align="right">
            <q-btn
              title="cancel"
              type="reset"
              unelevated
              :label="$t('action.cancel')"
              v-close-popup
            />
            <q-btn
              title="submit"
              type="submit"
              flat
              :label="$t('action.submit')"
              color="primary"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-table
      ref="tableRef"
      flat
      selection="multiple"
      v-model:selected="selected"
      :rows="rows"
      :columns="columns"
      row-key="id"
      v-model:pagination="pagination"
      :loading="loading"
      binary-state-sort
      @request="onRequest"
      class="full-width"
    >
      <template v-slot:top-left>
        <q-input
          dense
          filled
          v-model="filter.username!.value"
          clearable
          style="max-width: 200px"
          placeholder="Search"
        >
          <template v-slot:prepend>
            <q-icon :name="actionIcon('search')" />
          </template>
        </q-input>
        <q-btn
          title="refresh"
          round
          padding="xs"
          flat
          color="primary"
          class="q-ml-sm"
          :disable="loading"
          :icon="actionIcon('refresh')"
          @click="refresh"
        />
      </template>
      <template v-slot:top-right>
        <q-btn
          v-if="hasAction($route.name, 'create')"
          title="create"
          round
          padding="xs"
          color="primary"
          class="q-ml-sm"
          :disable="loading"
          :icon="actionIcon('create')"
          @click="saveRow()"
        />
        <q-btn
          v-if="hasAction($route.name, 'import')"
          title="import"
          round
          padding="xs"
          flat
          color="primary"
          class="q-mx-sm"
          :disable="loading"
          :icon="actionIcon('import')"
          @click="importRow"
        />
        <q-btn
          v-if="hasAction($route.name, 'export')"
          title="export"
          round
          padding="xs"
          flat
          color="primary"
          :icon="actionIcon('export')"
          @click="onExport"
        />
      </template>

      <template v-slot:header="props">
        <q-tr :props="props">
          <q-th auto-width>
            <q-checkbox dense color="primary" v-model="props.selected" />
          </q-th>
          <q-th v-for="col in props.cols" :key="col.name" :props="props">
            {{ $t(`label.${col.label}`) }}
          </q-th>
        </q-tr>
      </template>

      <template v-slot:body-cell-username="props">
        <q-td :props="props">
          <div class="row items-center">
            <q-avatar size="32px">
              <img
                alt="avatar"
                :src="`https://cdn.leafage.top/${props.row.username}.jpg`"
              />
            </q-avatar>
            <div class="column q-ml-sm">
              <span class="text-subtitle">
                {{ props.row.fullName }}
              </span>
              <span class="text-caption text-grey-7">{{
                props.row.username
              }}</span>
            </div>
          </div>
        </q-td>
      </template>
      <template v-slot:body-cell-enabled="props">
        <q-td :props="props">
          <q-badge
            :color="props.row.enabled ? 'positive' : 'negative'"
            rounded
            class="q-mr-xs"
          />
          {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
        </q-td>
      </template>
      <template v-slot:body-cell-id="props">
        <q-td :props="props">
          <q-btn
            v-if="hasAction($route.name, 'modify')"
            title="modify"
            padding="xs"
            flat
            round
            color="primary"
            :icon="actionIcon('modify')"
            @click="saveRow(props.row)"
          />
          <q-btn
            v-if="
              hasAction($route.name, 'remove') &&
              user &&
              user.id !== props.row.id
            "
            title="remove"
            padding="xs"
            flat
            round
            color="negative"
            :icon="actionIcon('remove')"
            @click="removeRow(props.row.id, props.row.fullName)"
            class="q-mx-sm"
          />
          <q-btn
            v-if="props.row.enabled && hasAction($route.name, 'disable')"
            title="disable"
            padding="xs"
            flat
            round
            color="warning"
            :icon="actionIcon('disable')"
            @click="disableRow(props.row.id)"
          />
          <q-btn
            v-else-if="hasAction($route.name, 'enable')"
            title="enable"
            padding="xs"
            flat
            round
            color="positive"
            :icon="actionIcon('enable')"
            @click="enableRow(props.row.id)"
          />
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import {
  createPatrol,
  enablePatrol,
  disablePatrol,
  modifyPatrol,
  removePatrol,
  retrievePatrols
} from "@/api/audits/patrols";
import type { Filter, Pagination, Patrol } from "@/types";
import { exportTable, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { useUserStore } from "@/stores/user";
import { Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const userStore = useUserStore();
const { user } = userStore;

const visible = ref<boolean>(false);
const importVisible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<Patrol>>([]);
const filter = reactive<Filter<Patrol>>({
  username: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: Patrol = {
  id: null,
  username: "",
  fullName: "",
  email: "",
  role: ""
};
const form = ref<Patrol>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<Patrol>[] = [
  {
    name: "username",
    label: "username",
    align: "left",
    field: "username",
    sortable: true
  },
  {
    name: "email",
    label: "email",
    align: "center",
    field: "email",
    sortable: true
  },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  { name: "id", label: "actions", align: "center", field: "id" }
];

onMounted(() => {
  refresh();
});

async function onRequest(
  props: Parameters<NonNullable<QTableProps["onRequest"]>>[0]
) {
  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = props.pagination;
  const params: Pagination = { page, size: rowsPerPage };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  try {
    const res = await retrievePatrols(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    rows.value = res.data.content;
    pagination.value.rowsNumber = res.data.page.totalElements;
  } catch {
    rows.value = [];
    pagination.value.rowsNumber = 0;
  } finally {
    loading.value = false;
  }
}

function importRow() {
  importVisible.value = true;
}

function refresh() {
  tableRef.value?.requestServerInteraction();
}

async function enableRow(id: number) {
  try {
    await enablePatrol(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.enable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

async function disableRow(id: number) {
  try {
    await disablePatrol(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.disable") }),
      type: "negative"
    });
  }
}

function onExport() {
  const exportColumns = columns.map(col => ({
    ...col,
    label: t(`label.${col.label}`)
  }));
  exportTable(exportColumns, rows.value);
}

function saveRow(row?: Patrol) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

function removeRow(id: number, fullName: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      module: t("page.users"),
      data: fullName
    }),
    html: true,
    cancel: {
      label: t("action.cancel"),
      flat: true,
      color: "primary"
    },
    ok: {
      label: t("tips.removeButtonText"),
      flat: true,
      color: "negative"
    },
    persistent: true
  }).onOk(async () => {
    if (id === null) {
      return;
    }

    try {
      await removePatrol(id);
      refresh();
      Notify.create({
        message: t("message.success", { action: t("action.remove") }),
        type: "positive"
      });
    } catch {
      Notify.create({
        message: t("message.error", { action: t("action.remove") }),
        type: "negative"
      });
    }
  });
}

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyPatrol(form.value.id, form.value);
    } else {
      await createPatrol(form.value);
    }
    visible.value = false;
    Notify.create({
      message: t("message.success", {
        action: form.value.id ? t("action.modify") : t("action.create")
      }),
      type: "positive"
    });

    refresh();
  } catch {
    Notify.create({
      message: t("message.error", {
        action: form.value.id ? t("action.modify") : t("action.create")
      }),
      type: "negative"
    });
  }
}
</script>
