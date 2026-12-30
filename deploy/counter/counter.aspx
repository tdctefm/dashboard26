<%@ Page Language="C#" %>
<%@ Import Namespace="System.IO" %>
<%@ Import Namespace="System.Text" %>
<%@ Import Namespace="System.Text.RegularExpressions" %>
<script runat="server">
    static readonly object SyncRoot = new object();
    static readonly Regex SitePattern = new Regex("^[A-Za-z0-9_-]{1,32}$");

    static string Esc(string s)
    {
        return (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ");
    }

    protected void Page_Load(object sender, EventArgs e)
    {
        Response.ContentType = "application/json; charset=utf-8";
        Response.Cache.SetCacheability(HttpCacheability.NoCache);
        Response.AddHeader("Access-Control-Allow-Origin", "*");

        string action = Request.QueryString["action"] ?? "";
        string site = (Request.QueryString["site"] ?? "").Trim();
        if (site.Length > 0 && !SitePattern.IsMatch(site))
        {
            Response.StatusCode = 400;
            Response.Write("{\"error\":\"invalid site\"}");
            return;
        }
        string suffix = site.Length > 0 ? "_" + site : "";

        string file = Server.MapPath("App_Data/counter" + suffix + ".txt");
        string lastFile = Server.MapPath("App_Data/last" + suffix + ".txt");
        string logFile = Server.MapPath("App_Data/visits" + suffix + ".log");

        try
        {
            int count;
            string last = "";
            string[] lines = new string[0];
            lock (SyncRoot)
            {
                string dir = Path.GetDirectoryName(file);
                if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);

                count = 0;
                if (File.Exists(file))
                {
                    int.TryParse(File.ReadAllText(file, Encoding.UTF8).Trim(), out count);
                }

                if (File.Exists(lastFile))
                {
                    last = File.ReadAllText(lastFile, Encoding.UTF8).Trim();
                }

                if (File.Exists(logFile))
                {
                    lines = File.ReadAllText(logFile, Encoding.UTF8).Split(new char[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                }

                if (string.Equals(action, "hit", StringComparison.OrdinalIgnoreCase))
                {
                    count++;
                    last = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");
                    string ip = (Request.UserHostAddress ?? "").Trim();
                    string[] next = new string[lines.Length + 1];
                    Array.Copy(lines, next, lines.Length);
                    next[lines.Length] = last + "\t" + ip;
                    if (next.Length > 500)
                    {
                        string[] kept = new string[500];
                        Array.Copy(next, next.Length - 500, kept, 0, 500);
                        next = kept;
                    }
                    lines = next;
                    File.WriteAllText(file, count.ToString(), new UTF8Encoding(false));
                    File.WriteAllText(lastFile, last, new UTF8Encoding(false));
                    File.WriteAllLines(logFile, lines, new UTF8Encoding(false));
                }
                else if (string.Equals(action, "reset", StringComparison.OrdinalIgnoreCase))
                {
                    count = 0;
                    lines = new string[0];
                    File.WriteAllText(file, "0", new UTF8Encoding(false));
                    File.WriteAllText(logFile, "", new UTF8Encoding(false));
                }
            }

            string json = "{\"count\":" + count + ",\"last\":\"" + Esc(last) + "\",\"visits\":[";
            for (int i = lines.Length - 1; i >= 0; i--)
            {
                string[] p = lines[i].Split('\t');
                if (i != lines.Length - 1) json += ",";
                json += "{\"time\":\"" + Esc(p.Length > 0 ? p[0] : "") + "\",\"ip\":\"" + Esc(p.Length > 1 ? p[1] : "") + "\"}";
            }
            json += "]}";
            Response.Write(json);
        }
        catch (Exception ex)
        {
            Response.StatusCode = 500;
            Response.Write("{\"error\":\"" + Esc(ex.Message) + "\"}");
        }
    }
</script>
