<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card style="min-width: 25em">
        <q-form @submit="onSubmit">
          <q-card-section>
            <div class="text-h6">{{
              form.id ? $t("action.modify") : $t("action.create")
            }}</div>
          </q-card-section>

          <q-card-section>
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
          </q-card-section>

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

    <div class="row q-gutter-md">
      <div class="col-2">
        <q-card flat>
          <q-card-section>
            <q-tree
              :nodes="treeDatas"
              node-key="id"
              label-key="name"
              v-model:selected="treeSelected"
              @update:selected="refresh()"
            />
          </q-card-section>
        </q-card>
      </div>
      <div class="col">
        <q-table
          ref="tableRef"
          flat
          selection="multiple"
          v-model:selected="selected"
          :rows="rows"
          :columns="columns"
          row-key="id"
          :pagination="pagination"
          :loading="loading"
          binary-state-sort
          @request="onRequest"
          class="full-width col"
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

          <template v-slot:body-cell-members="props">
            <q-td :props="props">
              <template
                v-if="props.row.members && props.row.members.length > 0"
              >
                <q-avatar
                  v-for="(member, index) in visibleArray<User>(
                    props.row.members,
                    5
                  )"
                  :key="index"
                  size="32px"
                  :style="{
                    left: `${index * -2}px`,
                    border: '2px solid white'
                  }"
                >
                  <img
                    :src="`https://cdn.leafage.top/${member.username}`"
                    :alt="`avater_${index}`"
                  />
                </q-avatar>
                <q-chip
                  color="primary"
                  text-color="white"
                  class="q-mr-xs"
                  size="sm"
                  v-if="props.row.members.length > 5"
                >
                  + {{ props.row.members.length - 5 }}
                  <q-tooltip>
                    <q-avatar
                      v-for="(member, index) in props.row.members.slice(5)"
                      :key="index"
                      size="3em"
                      :style="{
                        left: `${(index as number) * -2}px`,
                        border: '2px solid white'
                      }"
                    >
                      <img
                        :src="`https://cdn.leafage.top/${member.username}`"
                        :alt="`avater_${index}`"
                      />
                    </q-avatar>
                  </q-tooltip>
                </q-chip>
              </template>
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
                @click="saveRow(props.row.id)"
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
                      v-if="hasAction($route.name, 'role')"
                    >
                      <q-item-section>
                        <q-btn
                          title="role"
                          padding="xs"
                          flat
                          round
                          color="positive"
                          :icon="actionIcon('role')"
                          @click="relationRow(props.row.id)"
                        />
                      </q-item-section>
                    </q-item>

                    <q-item
                      clickable
                      v-close-popup
                      v-if="hasAction($route.name, 'member')"
                    >
                      <q-item-section>
                        <q-btn
                          title="member"
                          padding="xs"
                          flat
                          round
                          color="positive"
                          :icon="actionIcon('member')"
                          @click="relationRow(props.row.id)"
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
      </div>
    </div>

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
            :headers="[
              {
                name: 'Authorization',
                value: `Bearer ${userStore.accessToken}`
              }
            ]"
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
  createGroup,
  enableGroup,
  fetchGroup,
  importGroups,
  modifyGroup,
  removeGroup,
  retrieveGroups,
  retrieveGroupTree,
  retrieveGroupPrivileges
} from "@/api/system/groups";
import { useUserStore } from "@/stores/user";
import type {
  Filter,
  Group,
  Pagination,
  User,
  TreeNode,
  PrivilegeActions
} from "@/types";
import { exportTable, visibleArray, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import AuthorizeConfig from "../privileges/AuthorizeConfig.vue";

const { t } = useI18n();
const userStore = useUserStore();

const visible = ref<boolean>(false);
const importVisible = ref<boolean>(false);
const authorizeVisible = ref<boolean>(false);
const authorizeLoading = ref<boolean>(false);
const authorizeRef = ref<InstanceType<typeof AuthorizeConfig>>();

const treeDatas = ref<TreeNode[]>([]);
const treeSelected = ref<string>("");

const tableRef = ref<QTable>();
const rows = ref<Array<Group>>([]);
const filter = reactive<Filter<Group>>({
  name: { op: "like", value: undefined },
  superiorId: { op: "eq", value: null }
});
const loading = ref<boolean>(false);

const initialValues: Group = {
  id: null,
  name: "",
  superiorId: null
};
const form = ref<Group>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: false,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);
const authorities = ref<Array<PrivilegeActions>>([]);

const columns: QTableColumn<Group>[] = [
  { name: "name", label: "name", align: "left", field: "name", sortable: true },
  { name: "members", label: "members", align: "center", field: "members" },
  { name: "id", label: "actions", field: "id" }
];

onMounted(async () => {
  await requestTree();
  refresh();
});

/**
 * 查询树
 */
async function requestTree() {
  try {
    const res = await retrieveGroupTree();
    treeDatas.value = res.data;
  } catch {
    treeDatas.value = [];
  }
}

/**
 * 查询列表
 */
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

  filter.superiorId!.value = treeSelected.value
    ? Number(treeSelected.value)
    : null;
  try {
    const res = await retrieveGroups(params, filter);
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

function relationRow(id: number) {
  // id
  alert(id);
}

async function enableRow(id: number) {
  try {
    await enableGroup(id);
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

async function saveRow(id?: number) {
  form.value = { ...initialValues };
  // You can populate the form with existing user data based on the id
  if (id) {
    try {
      const res = await fetchGroup(id);
      form.value = res.data;
    } catch {
      form.value = { ...initialValues };
    }
  }
  visible.value = true;
}

function removeRow(id: number, name: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", { module: t("page.groups"), data: name }),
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
      await removeGroup(id);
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
    const res = await retrieveGroupPrivileges(id);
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
      await modifyGroup(form.value.id, form.value);
    } else {
      await createGroup(form.value);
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
    const res = await importGroups(files[0]);
    return res.data;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
  }
}
</script>
