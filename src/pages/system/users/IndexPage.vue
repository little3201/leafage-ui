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
            class="q-mx-sm"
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
          />
          <q-btn
            title="more"
            padding="xs"
            flat
            round
            dropdown-icon="none"
            color="primary"
            :icon="actionIcon('more')"
            class="q-mx-sm"
          >
            <q-menu anchor="bottom right" self="top right">
              <q-list dense>
                <q-item
                  clickable
                  v-close-popup
                  v-if="props.row.enable && hasAction($route.name, 'disable')"
                >
                  <q-item-section>
                    <q-btn
                      title="disable"
                      padding="xs"
                      flat
                      round
                      color="positive"
                      :icon="actionIcon('disable')"
                      @click="disableRow(props.row.id)"
                    />
                  </q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  v-else-if="hasAction($route.name, 'enable')"
                >
                  <q-item-section>
                    <q-btn
                      title="enable"
                      padding="xs"
                      flat
                      round
                      color="positive"
                      :icon="actionIcon('enable')"
                      @click="enableRow(props.row.id)"
                    />
                  </q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  v-if="hasAction($route.name, 'role')"
                >
                  <q-btn
                    title="role"
                    padding="xs"
                    flat
                    round
                    color="negative"
                    :icon="actionIcon('role')"
                    @click="configRole(props.row.id)"
                  />
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <!-- import -->
    <q-dialog v-model="importVisible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("action.import") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <q-uploader
            flat
            bordered
            :factory="onUpload"
            @uploaded="onUploaded"
            accept=".csv,.xls,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import {
  createUser,
  enableUser,
  importUsers,
  modifyUser,
  removeUser,
  retrieveUsers,
  disableUser,
  addRoles,
  removeRoles
} from "@/api/system/users";
import type { Filter, Pagination, User } from "@/types";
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
const rows = ref<Array<User>>([]);
const filter = reactive<Filter<User>>({
  username: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: User = {
  id: null,
  username: "",
  fullName: "",
  email: ""
};
const form = ref<User>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<User>[] = [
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
  { name: "id", label: "actions", field: "id" }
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
    const res = await retrieveUsers(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    rows.value = res.data.content;
    pagination.value.rowsNumber = res.data.totalElements;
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
    await enableUser(id);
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
    await disableUser(id);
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

async function saveRow(row?: User) {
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
      await removeUser(id);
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

async function configRole(id: number) {
  try {
    const res = await addRoles(id, []);
    form.value = { ...res.data };
    visible.value = true;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.modify") }),
      type: "negative"
    });
  }
}

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyUser(form.value.id, form.value);
    } else {
      await createUser(form.value);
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

function onUploaded() {
  importVisible.value = false;
  refresh();
  Notify.create({
    message: t("message.success", { action: t("action.import") }),
    type: "positive"
  });
}

async function onUpload(files: readonly File[]) {
  if (!files || files.length === 0 || !files[0]) {
    throw new Error("No file provided");
  }
  try {
    const res = await importUsers(files[0]);
    return res.data;
  } catch (error) {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
    throw error;
  }
}
</script>
