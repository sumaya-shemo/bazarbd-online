resource "random_password" "db" {
  length  = 20
  special = false
}

resource "aws_db_subnet_group" "main" {
  name       = "${var.project}-db-subnets"
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_db_instance" "main" {
  identifier             = "${var.project}-db"
  engine                 = "mysql"
  engine_version         = "8.0"
  instance_class         = "db.t3.micro"
  allocated_storage      = 20
  db_name                = "bazarbd"
  username               = "bazar"
  password               = random_password.db.result
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  skip_final_snapshot    = true
  publicly_accessible    = false
}

locals {
  ssm_params = {
    db_host     = { value = aws_db_instance.main.address, type = "String" }
    db_user     = { value = aws_db_instance.main.username, type = "String" }
    db_name     = { value = aws_db_instance.main.db_name, type = "String" }
    db_password = { value = random_password.db.result, type = "SecureString" }
  }
}

resource "aws_ssm_parameter" "db" {
  for_each = local.ssm_params
  name     = "/${var.project}/${each.key}"
  type     = each.value.type
  value    = each.value.value
}
