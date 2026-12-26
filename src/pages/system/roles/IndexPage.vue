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
                v-model="form.name"
                :label="$t('label.name')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
              />
              <q-input
                outlined
                dense
                v-model="form.code"
                :label="$t('label.code')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
              />
            </div>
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

    <q-dialog v-model="authorizeVisible" persistent>
      <q-card class="full-width" style="max-width: 60em">
        <q-card-section>
          <div class="text-h6">{{ $t("action.authorize") }}</div>
        </q-card-section>

        <q-card-section>
          <AuthorizeConfig
            ref="authorizeRef"
            :target-id="form.id"
            :selected="authorities"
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
            :loading="authorizeLoading"
            :label="$t('action.submit')"
            color="primary"
            @click="onAuthorizeSubmit"
          />
        </q-card-actions>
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
          debounce="300"
          filled
          v-model="filter.name!.value"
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
          @click="exportTable(columns, rows)"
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
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            padding="xs"
            flat
            round
            color="negative"
            :icon="actionIcon('remove')"
            @click="removeRow(props.row.id, props.row.name)"
            class="q-mx-sm"
          />
          <q-btn
            title="more"
            padding="xs"
            flat
            round
            dropdown-icon="none"
            color="primary"
            :icon="actionIcon('more')"
          >
            <q-menu anchor="bottom right" self="top right">
              <q-list dense>
                <q-item
                  clickable
                  v-close-popup
                  v-if="props.row.enabled && hasAction($route.name, 'disable')"
                >
                  <q-item-section>
                    <q-btn
                      title="disable"
                      padding="xs"
                      flat
                      round
                      color="warning"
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
                  v-if="hasAction($route.name, 'authorize')"
                >
                  <q-btn
                    title="authorize"
                    padding="xs"
                    flat
                    round
                    color="negative"
                    :icon="actionIcon('authorize')"
                    @click="authorizeRow(props.row.id)"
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
  authorize,
  createRole,
  enableRole,
  disableRole,
  importRoles,
  modifyRole,
  removeRole,
  retrieveRoles,
  retrieveRolePrivileges
} from "@/api/system/roles";
import type { Filter, Pagination, Role, PrivilegeActions } from "@/types";
import { exportTable, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import AuthorizeConfig from "../privileges/AuthorizeConfig.vue";

const { t } = useI18n();

const visible = ref<boolean>(false);
const importVisible = ref<boolean>(false);
const authorizeVisible = ref<boolean>(false);
const authorizeLoading = ref<boolean>(false);
const authorizeRef = ref<InstanceType<typeof AuthorizeConfig>>();

const tableRef = ref<QTable>();
const rows = ref<Array<Role>>([]);
const filter = reactive<Filter<Role>>({
  name: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: Role = {
  id: null,
  name: "",
  code: ""
};
const form = ref<Role>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);
const authorities = ref<Array<PrivilegeActions>>([]);

const columns: QTableColumn<Role>[] = [
  {
    name: "name",
    label: "name",
    align: "left",
    field: "name",
    sortable: true
  },
  {
    name: "code",
    label: "code",
    align: "center",
    field: "code",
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
    const res = await retrieveRoles(params, filter);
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
    await enableRole(id);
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
    await disableRole(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

function saveRow(row?: Role) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

function removeRow(id: number, name: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", { module: t("page.roles"), data: name }),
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
      await removeRole(id);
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

/**
 * 认证弹出框
 * @param id 主键
 */
async function authorizeRow(id: number) {
  authorities.value = [];
  form.value.id = id;

  try {
    const res = await retrieveRolePrivileges(id);
    authorities.value = res.data;
  } catch {
    authorities.value = [];
  }

  authorizeVisible.value = true;
}

/**
 * 授权提交
 */
async function onAuthorizeSubmit() {
  if (!form.value.id) return;

  const authorities = authorizeRef.value?.checkedAuthorities();
  if (!authorities) return;

  authorizeLoading.value = true;
  try {
    await authorize(form.value.id, authorities);
    authorizeVisible.value = false;
    Notify.create({
      message: t("message.success", { action: t("action.authorize") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.authorize") }),
      type: "negative"
    });
  } finally {
    authorizeLoading.value = false;
  }
}

async function onSubmit() {
  try {
    if (form.value.id) {
      await modifyRole(form.value.id, form.value);
    } else {
      await createRole(form.value);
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
    const res = await importRoles(files[0]);
    return res.data;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
  }
}
</script>
