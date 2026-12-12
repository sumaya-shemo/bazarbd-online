*Part A: Understand the Story*

**Post-Mortem of Eid night: How Auto Scaling Helped Keep the Website Running**

Before, the website depended on just one EC2 instance. If that server went down, the whole website went down with it.

Here's what happened after Auto Scaling was set up:

- **12:00 – Traffic starts increasing.** More users visit the website, putting more pressure on the server.
- **12:03 – CPU usage reaches 60%.** CloudWatch detects the high usage and sends an alarm.
- **12:04 – New servers start launching.** Auto Scaling adds more EC2 instances to handle the extra traffic.
- **12:07 – The new servers are ready.** They pass the load balancer's health checks and start handling requests.
- **12:11 – The load is shared.** Traffic is spread across several servers, CPU usage goes down, and the website stays online.

**Non-technical Person Like BazarBD's Accountant:** Think of a restaurant on a busy festival night. You don't need 50 waiters every day, only when the restaurant gets busy. Auto Scaling works the same way. It adds more servers when more people visit the website and removes the extra ones when traffic drops. This saves money because you only use what you need, and the website keeps working without showing customers an error.

**AMI vs. Launch Template**

Think of it like ordering food at a restaurant.

An **AMI** is like a ready-made dish. It contains the operating system, app, and software needed to run the server.

A **Launch Template** is like an order slip. It tells AWS how to set up the server, including its size, security settings, login key, storage, permissions, tags, and which AMI to use.

**Simply word:** The AMI is what goes into the server, and the Launch Template tells AWS how to set it up.

**Health Checks:** EC2 checks if the server is running. ELB (Elastic Load Balancing) checks if my app is working. It visits a page like /health and expects a 200 response.

For example, my server may be running, but Node.js app might crash. Or it might lose its database connection.

EC2 may still say the server is healthy. But ELB will mark it as unhealthy.

ELB helps keep users away from a broken app. This works when your Auto Scaling Group is set to use ELB health checks.

**Self-Healing: How Recovery Works**

1. **A server fails.** One EC2 instance stops working.
2. **The load balancer detects the problem.** It stops sending traffic to that server.
3. **Auto Scaling notices the failure.** It sees that one server is missing.
4. **A new server starts.** Auto Scaling launches a replacement using the Launch Template.
5. **The new server gets ready.** It starts up and passes the health check.
6. **Traffic returns to normal.** The load balancer starts sending requests to the new server.

**The best part:** Everything happens automatically. No one needs to fix it manually.

*Part B: Creative & Scenario-Based*

**Scaling policy table:**

| **Situation**                                      | **Scaling Policy** | **Why it works**                                                         |
| -------------------------------------------------- | ------------------ | ------------------------------------------------------------------------ |
| (a) Traffic slowly goes up and down                | Target Tracking    | Automatically adds or removes servers to keep CPU usage near the target. |
| (b) Traffic suddenly jumps 10x during a flash sale | Step Scaling       | Adds more servers when traffic rises sharply.                            |
| (c) Traffic increases every Friday at 9 PM         | Scheduled Scaling  | Adds servers before the busy time starts.                                |

**Min / Desired / Max:** Setting the maximum to 100 can cause problems. A bug or DDoS attack could launch too many servers and increase costs. It could also use up all database connections, hit AWS limits, or overload the database.

**Suggested settings:**

- **Min: 2** – Keep at least two servers running across two Availability Zones.
- **Desired: 2** – Start with two servers.
- **Max: 6–8** – Allow more servers when traffic increases, but keep costs under control.

Choose these numbers based on what database can handle, budget, and load test results.

**Cooldown:** Sometimes, Auto Scaling adds and removes servers too quickly. This is called _flapping_.

For example, it adds a server, then removes it before the new server has time to handle traffic. Soon after, it adds another one.

**How to fix it:**

- **Set a warmup time:** Give new servers about 2–5 minutes to start up and get ready.
- **Wait longer before removing servers:** This helps avoid removing servers too soon.
- **Set sensible alarm limits:** This stops Auto Scaling from reacting to every small change in CPU usage.

This helps keep the number of servers stable and avoids unnecessary changes.

**CI/CD headache:** When Auto Scaling launches a new server, it uses the AMI set in the Launch Template. This means the new server might run old code.

**How to fix it:** Set up CodeDeploy to work with the Auto Scaling Group. When a new server starts, CodeDeploy installs the latest successful version of the app before the server starts handling traffic.

This way, new servers run the correct version of the code.

**Blue/Green Deployment:** Imagine you own two shops, Blue and Green.

Customers are shopping at Blue while you set up Green in the background. You stock it, test everything, and make sure it's ready.

Once Green is ready, you switch the signboard (ALB traffic) so customers go to Green instead.

But then, a customer reports a problem. No worries! You quickly switch the signboard back to Blue. Customers can keep shopping while you fix Green.

You keep Blue open for a while, just in case you need it again. Once Green works well and everything looks good, you can finally close Blue.

**The main idea:** You can release new code with less risk and quickly go back to the old version if something goes wrong.

**Deployment Methods Compared**

| **Method**     | **Advantages**             | **Disadvantages**                                                                     | **Cost** | **Rollback**                          |
| -------------- | -------------------------- | ------------------------------------------------------------------------------------- | -------- | ------------------------------------- |
| **In-Place**   | Simple and cheap           | May cause downtime                                                                    | Lowest   | Slow — reinstall old code             |
| **Rolling**    | No full outage             | Old and new versions run together; fewer resources may be available during the update | Low      | Takes some time                       |
| **Blue/Green** | No downtime; safer release | Need extra servers for a while                                                        | Highest  | Fast — switch back to the old version |

**My choice for the night before Eid:** Blue/Green deployment. If something goes wrong, we can quickly switch back to the old version. This is especially important when lots of people are using the website.

**Another safe option:** Don't release any changes before Eid. If an update isn't necessary, it's better to wait until the busy period is over.

**IaC (Infrastructure as Code): Why Terraform Is Better**

Creating Auto Scaling Groups manually in the AWS Console can cause problems. It's hard to track changes, mistakes can go unnoticed, and copying the same setup to another AWS account takes time. Removing everything later can also be a hassle.

**Terraform makes this easier:**

- **Track changes:** Git keeps a history of what changed and when.
- **Check before applying:** Terraform shows what will change before making updates.
- **Review changes:** Teammates can check the code before it's applied.
- **Reuse the setup:** You can create the same environment in another AWS account.
- **Clean up easily:** You can use one command to remove the resources Terraform manages.

Terraform makes infrastructure easier to manage, review, repeat, and clean up. It reduces manual work and helps prevent mistakes.

*Hands-on Part C (Auto Scaling)*
**Task 1: Architecture Diagram**
```mermaid 
flowchart TB
    Users(["Internet / Users"])

    subgraph VPC["VPC 10.0.0.0/16"]
        IGW["Internet Gateway"]

        subgraph AZA["Availability Zone A"]
            subgraph PubA["Public Subnet A"]
                ALBA["ALB node (AZ-A)"]
                NATA["NAT Gateway"]
            end
            subgraph AppA["Private Subnet A - App"]
                EC2A["Backend EC2 #1"]
            end
            subgraph DBA["Private Subnet A - DB"]
                DBP[("RDS MySQL Primary")]
            end
        end

        subgraph AZB["Availability Zone B"]
            subgraph PubB["Public Subnet B"]
                ALBB["ALB node (AZ-B)"]
            end
            subgraph AppB["Private Subnet B - App"]
                EC2B["Backend EC2 #2"]
            end
            subgraph DBB["Private Subnet B - DB"]
                DBS[("RDS Standby (optional)")]
            end
        end

        TG{{"Target Group<br/>ELB health check: /health"}}
        ASG["Backend Auto Scaling Group<br/>min 2 / desired 2 / max 6<br/>Launch Template + Golden AMI"]
    end

    %% Inbound traffic flow
    Users -->|"1. HTTP/HTTPS"| IGW
    IGW -->|"2"| ALBA
    IGW -->|"2"| ALBB
    ALBA -->|"3"| TG
    ALBB -->|"3"| TG
    TG -->|"4. healthy targets only"| EC2A
    TG -->|"4. healthy targets only"| EC2B
    EC2A -->|"5. SQL 3306"| DBP
    EC2B -->|"5. SQL 3306"| DBP

    %% Outbound traffic from private instances
    EC2A -.->|"updates / outbound"| NATA
    EC2B -.->|"updates / outbound"| NATA
    NATA -.-> IGW

    %% Management and replication
    ASG -.->|"launches / replaces"| EC2A
    ASG -.->|"launches / replaces"| EC2B
    ASG -.->|"registers instances"| TG
    DBP -.->|"replication"| DBS

```


*Part D: Hands-on Tasks — CI/CD & Terraform*

**Task 6: Pipeline**

CodePipeline: Source (GitHub via CodeStar connection) → Build (CodeBuild with buildspec.yml) → Deploy (CodeDeploy).

A small three-tier shop: **Nginx + HTML frontend → Node.js/Express API → MySQL** (with seed data), built and deployed by **GitHub Actions**.

```
bazarbd-online/
├── backend/            Express API (products, orders, health checks) + tests
├── frontend/           Static shop page + Nginx config (proxies /api to backend)
├── database/           schema.sql, seed.sql, create_app_user.sql
├── deploy/             systemd unit + CodeDeploy hook scripts
├── terraform/          AWS infrastructure (ALB, ASG, RDS, CodeDeploy, OIDC)
├── appspec.yml         CodeDeploy application spec
├── docker-compose.yml  Run everything locally
└── .github/workflows/  ci.yml (test) and deploy.yml (CodeDeploy)
```

**Task 7:Zero downtime.** Change the API to return a version (e.g. v1 → v2). Run a curl loop printing the version and status code, trigger the pipeline, and show all 200s with the version switching.
**Task 8: New instance gets the latest code.** After the deploy, raise desired capacity from 2 to 3. Show the new instance in the CodeDeploy deployment history and curl returning v2 from it.
## CI/CD with GitHub Actions

**`ci.yml`** (every PR and push to `main`): spins up a MySQL 8 service, runs unit tests, loads `schema.sql` + `seed.sql`, verifies seed rows, starts the API and smoke-tests it against the real DB, then builds both Docker images.

**`deploy.yml`** (after CI passes on `main`, or manual): zips `appspec.yml + backend + deploy`, uploads to S3, creates an AWS CodeDeploy deployment targeting your Auto Scaling Group, and waits for success. It stamps the version as `1.0.0-<git-sha>` so `/api/version` visibly changes after each release.

### Task 9: Terraform. AWS setup (Terraform does the heavy lifting)
```bash
cd terraform
terraform init
terraform apply -var="github_repo=<your-user>/<your-repo>"
```
This creates the VPC, ALB, Target Group, Launch Template, Backend ASG (CPU target tracking), RDS MySQL, SSM parameters for DB credentials, the S3 artifact bucket, CodeDeploy app/group, and a GitHub OIDC role. Then in GitHub:

1. **Settings -> Secrets and variables -> Actions -> Secrets:** add `AWS_ROLE_ARN` = Terraform output `github_actions_role_arn`.
2. **Variables** (optional, defaults match Terraform): `ARTIFACT_BUCKET` = output `artifact_bucket` (required), `AWS_REGION` (default `ap-southeast-1`), `CODEDEPLOY_APP` (`bazarbd-app`), `CODEDEPLOY_GROUP` (`bazarbd-backend`).
3. Push to `main` -> CI passes -> `deploy.yml` ships the bundle. Open `http://<alb_dns>/` for the shop and `/api/version` to see the release.

On each instance CodeDeploy's `AfterInstall` hook reads DB credentials from SSM, writes `/etc/bazarbd.env`, and runs `database/init.sh`, which creates the tables and loads the seed data **only if the database is empty** (safe to run on every deployment and on every new ASG instance).

For load testing (Task 5) the service enables `/api/burn` (a 200 ms CPU burner) via `ENABLE_BURN=true`, e.g. `hey -z 5m -c 50 http://<alb_dns>/api/burn`. Remove that variable from `deploy/bazarbd-backend.service` for real production.

Destroy everything when finished: `terraform destroy -var="github_repo=..."`.

### Local tests without Docker
```bash
cd backend && npm ci && npm test
```

### Final Scene: Reflection

**Reply to Rakib Bhai message**

Dear Rakib Bhai,

Thank you for your kind message. It made my week!

Here is what changed since last Eid. Before, we had one server, so if it broke, the whole shop closed. Now we run at least two servers in two different locations, with a load balancer sending customers to whichever one is healthy.

The system now takes care of itself. When many customers arrive, it adds servers automatically. When the rush ends, it removes them, so we only pay for what we use. If a server breaks, a new one replaces it within minutes, and nobody has to wake up at midnight. New features are also released safely: customers keep shopping while the update happens, and if something goes wrong, we can go back to the old version immediately.

There is still room to improve. Our database is a single point we should protect with a backup copy and better scaling. We can add caching to make pages load faster, and later we could run in a second region as extra insurance.

Thank you for trusting me. Happy Eid, and may all your sales be big!

Warm regards,

